"""Source monitoring engine for HTML pages and PDF link discovery."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from datetime import datetime, timezone
import threading
from typing import Dict, List, Optional
from urllib.parse import urljoin

from bs4 import BeautifulSoup

from backend.collectors.http_client import AccessRestrictedError, SafeHttpClient
from backend.database.base import StorageBackend
from backend.database.schemas import (
    HealthStatus,
    Notification,
    Source,
    VerificationStatus,
)
from backend.logger import get_logger
from backend.validators.url_guard import UnsafeURLError, compute_sha256, validate_external_url

logger = get_logger("govit.monitor")


@dataclass
class DiscoveredLink:
    url: str
    title: str


_SKIP_PDF_KEYWORDS = (
    "policy",
    "policies",
    "annual_report",
    "annual-report",
    "annual report",
    "publication",
    "/ppts/",
    "bulletin",
    "newsletter",
    "blacklist",
    "faq",
    "regulation",
    "static_pdf",
    "handbook",
    "manual",
    "tender",
    "syllabus",
    "rti",
    "citizen-charter",
    "brochure",
    "booklet",
    "catalogue",
    "catalog",
    "vendor",
    "sub-contract",
    "works-contract",
    "works contract",
    "certificate-format",
    "certificate format",
    "ews-certificate",
    "obc-format",
    "sc_st_certificate",
    "pwd_certificate",
    "application-form",
    "application-format",
    "application form",
    "application format",
    "holiday",
    "circular",
    "flowchart",
    "appeal",
    "model career",
    "model-career",
    "selected candidate",
    "selected-candidate",
    "merit list",
    "merit-list",
    "admit card",
    "admit-card",
    "answer key",
    "answer-key",
    "csr",
    "result",
)
_HARD_NON_RECRUITMENT = (
    "holiday",
    "circular",
    "flowchart",
    "appeal",
    "model career",
    "model-career",
    "syllabus",
    "application form",
    "application format",
    "application-form",
    "application-format",
    "selected candidate",
    "selected-candidate",
    "merit list",
    "merit-list",
    "admit card",
    "admit-card",
    "answer key",
    "answer-key",
    "written examination result",
    "written exam result",
)
_RECRUIT_KEEP_KEYWORDS = (
    "recruit",
    "vacancy",
    "vacancies",
    "job",
    "career",
    "advt",
    "advertisement",
    "corrigendum",
    "programmer",
    "engineer",
    "developer",
    "consultant",
    "walk-in",
    "walkin",
)


def _is_likely_non_recruitment_pdf(url: str, title: str) -> bool:
    combined = f"{url} {title}".lower()
    if any(k in combined for k in _HARD_NON_RECRUITMENT):
        return True
    if any(k in combined for k in _RECRUIT_KEEP_KEYWORDS):
        return False
    return any(k in combined for k in _SKIP_PDF_KEYWORDS)


def discover_pdf_links(html: str, base_url: str) -> List[DiscoveredLink]:
    """Extract unique, validated recruitment PDF links from an HTML page."""
    soup = BeautifulSoup(html, "html.parser")
    seen: set[str] = set()
    links: List[DiscoveredLink] = []

    for anchor in soup.find_all("a", href=True):
        href = anchor["href"].strip()
        if not href or href.startswith(("#", "javascript:", "mailto:")):
            continue
        full_url = urljoin(base_url, href)
        if ".pdf" not in full_url.lower():
            continue
        try:
            safe_url = validate_external_url(full_url)
        except UnsafeURLError:
            continue
        if safe_url in seen:
            continue
        title = " ".join(anchor.get_text(" ", strip=True).split()) or safe_url.rsplit("/", 1)[-1]
        if _is_likely_non_recruitment_pdf(safe_url, title):
            continue
        seen.add(safe_url)
        links.append(DiscoveredLink(url=safe_url, title=title))

    return links


def is_source_due(source: Source, now: datetime) -> bool:
    """Return True if the source is enabled and due for a check."""
    if not source.enabled:
        return False
    if not source.last_checked_at:
        return True
    last_dt = datetime.fromisoformat(source.last_checked_at.replace("Z", "+00:00"))
    if last_dt.tzinfo is None:
        last_dt = last_dt.replace(tzinfo=timezone.utc)
    elapsed_hours = (now - last_dt).total_seconds() / 3600.0
    return elapsed_hours >= source.monitoring_frequency_hours


class SourceMonitor:
    """Monitors configured sources independently and records new notifications."""

    def __init__(self, storage: StorageBackend, client: SafeHttpClient) -> None:
        self.storage = storage
        self.client = client
        self.fetched_pdfs: Dict[str, bytes] = {}
        self._state_lock = threading.Lock()

    def check_source(
        self,
        source: Source,
        existing_hashes: set[str],
        now_iso: str,
        existing_urls: Optional[set[str]] = None,
        max_pdfs: int = 8,
    ) -> List[Notification]:
        """Check one source, returning any newly discovered notifications."""
        new_notifications: List[Notification] = []
        source.last_checked_at = now_iso
        known_urls = existing_urls or set()
        logger.info("Checking source %s (%s)", source.source_id, source.recruitment_page_url)

        try:
            page = self.client.get(source.recruitment_page_url)
            html_text = page.content.decode("utf-8", errors="replace")
            pdf_links = discover_pdf_links(html_text, page.url)[:max_pdfs]

            for link in pdf_links:
                with self._state_lock:
                    if link.url in known_urls:
                        continue
                    known_urls.add(link.url)
                try:
                    pdf_res = self.client.get(link.url)
                except Exception as exc:
                    logger.warning("Skipping PDF %s for %s: %s", link.url, source.source_id, exc)
                    continue

                doc_hash = compute_sha256(pdf_res.content)
                with self._state_lock:
                    self.fetched_pdfs[link.url] = pdf_res.content
                    if doc_hash in existing_hashes:
                        continue
                    existing_hashes.add(doc_hash)
                notif_id = f"{source.source_id}-{doc_hash[:12]}"
                new_notifications.append(
                    Notification(
                        notification_id=notif_id,
                        source_id=source.source_id,
                        organization=source.organization_name,
                        title=link.title,
                        official_notification_url=link.url,
                        source_url=source.recruitment_page_url,
                        document_type="pdf",
                        document_hash=doc_hash,
                        first_discovered_at=now_iso,
                        last_verified_at=now_iso,
                        verification_status=VerificationStatus.PAGE_DETECTED,
                    )
                )

            if new_notifications:
                source.last_detected_change_at = now_iso
            source.last_successful_check_at = now_iso
            source.health_status = HealthStatus.HEALTHY
            source.error_message = None

        except AccessRestrictedError as exc:
            source.health_status = HealthStatus.DEGRADED
            source.error_message = str(exc)
            logger.warning("Source %s restricted: %s", source.source_id, exc)
        except Exception as exc:
            source.health_status = HealthStatus.FAILED
            source.error_message = str(exc)
            logger.error("Source %s failed: %s", source.source_id, exc)

        return new_notifications

    def run(
        self,
        configured_sources: List[Source],
        force: bool = False,
        max_workers: int = 6,
    ) -> Dict[str, int]:
        """Run monitoring across all due sources concurrently without letting one failure stop others."""
        now = datetime.now(timezone.utc)
        now_iso = now.replace(microsecond=0).isoformat()

        stored_by_id = {s.source_id: s for s in self.storage.load_sources()}
        merged_sources: List[Source] = []
        for src in configured_sources:
            prev = stored_by_id.get(src.source_id)
            if prev is None:
                merged_sources.append(src)
            else:
                merged_sources.append(
                    src.model_copy(
                        update={
                            "last_checked_at": prev.last_checked_at,
                            "last_successful_check_at": prev.last_successful_check_at,
                            "last_detected_change_at": prev.last_detected_change_at,
                            "health_status": prev.health_status,
                            "error_message": prev.error_message,
                        }
                    )
                )

        notifications = self.storage.load_notifications()
        existing_hashes = {n.document_hash for n in notifications}
        existing_urls = {n.official_notification_url for n in notifications}

        due_sources = [s for s in merged_sources if force or is_source_due(s, now)]
        checked = len(due_sources)
        discovered = 0

        with ThreadPoolExecutor(max_workers=max(1, max_workers)) as pool:
            futures = [
                pool.submit(
                    self.check_source,
                    src,
                    existing_hashes,
                    now_iso,
                    existing_urls=existing_urls,
                )
                for src in due_sources
            ]
            for fut in as_completed(futures):
                created = fut.result()
                notifications.extend(created)
                discovered += len(created)

        failed = sum(1 for s in due_sources if s.health_status == HealthStatus.FAILED)
        self.storage.save_sources(merged_sources)
        self.storage.save_notifications(notifications)
        return {"checked": checked, "discovered": discovered, "failed": failed}
