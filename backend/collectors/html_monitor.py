"""Source monitoring engine for HTML pages and PDF link discovery."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from datetime import datetime, timezone
import threading
from typing import Dict, List, Optional
from urllib.parse import urljoin, urlparse
import xml.etree.ElementTree as ET

from bs4 import BeautifulSoup

from backend.collectors.http_client import AccessRestrictedError, SafeHttpClient
from backend.database.base import StorageBackend
from backend.database.schemas import (
    HealthStatus,
    Notification,
    ScraperType,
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
    document_type: str = "pdf"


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
    "authorised signatory",
    "authorized signatory",
    "shortlisted candidate",
    "list of shortlisted",
    "final selection",
    "provisional list",
    "user manual",
    "sbcollect",
    "sb collect",
    "making payment",
    "document verification",
    "rejected list",
    "previousquestionpaper",
    "questionpaper",
    "retired government",
    "/archive",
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
    "addendum",
    "extension",
    "date extended",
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
        href = anchor["href"].strip().replace("\\", "/")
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


def discover_detail_links(html: str, base_url: str, max_links: int = 5) -> List[DiscoveredLink]:
    """Find same-domain recruitment subpages that may hold PDFs or HTML notices."""
    soup = BeautifulSoup(html, "html.parser")
    base_host = (urlparse(base_url).hostname or "").lower()
    seen: set[str] = {base_url}
    links: List[DiscoveredLink] = []
    skip_ext = (".pdf", ".jpg", ".jpeg", ".png", ".gif", ".css", ".js", ".zip", ".doc", ".docx")
    for anchor in soup.find_all("a", href=True):
        href = anchor["href"].strip().replace("\\", "/")
        if not href or href.startswith(("#", "javascript:", "mailto:")):
            continue
        full_url = urljoin(base_url, href)
        lower = full_url.lower().split("?")[0]
        if any(lower.endswith(ext) for ext in skip_ext):
            continue
        try:
            safe_url = validate_external_url(full_url)
        except UnsafeURLError:
            continue
        if (urlparse(safe_url).hostname or "").lower() != base_host or safe_url in seen:
            continue
        title = " ".join(anchor.get_text(" ", strip=True).split())
        combined = f"{safe_url} {title}".lower()
        if _is_likely_non_recruitment_pdf(safe_url, title):
            continue
        if len(title) >= 6 and any(k in combined for k in _RECRUIT_KEEP_KEYWORDS):
            seen.add(safe_url)
            links.append(DiscoveredLink(url=safe_url, title=title, document_type="html"))
            if len(links) >= max_links:
                break
    return links


def discover_rss_links(xml_text: str, base_url: str, max_items: int = 12) -> List[DiscoveredLink]:
    """Extract recruitment links from RSS/Atom feeds."""
    links: List[DiscoveredLink] = []
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return links
    for item in root.findall(".//item")[:max_items]:
        raw_url = (item.findtext("link") or "").strip()
        title = " ".join((item.findtext("title") or "").split()) or raw_url
        if not raw_url:
            continue
        try:
            safe_url = validate_external_url(urljoin(base_url, raw_url))
        except UnsafeURLError:
            continue
        doc_type = "pdf" if ".pdf" in safe_url.lower() else "html"
        links.append(DiscoveredLink(url=safe_url, title=title, document_type=doc_type))
    return links


def discover_sitemap_links(xml_text: str, base_url: str, max_items: int = 12) -> List[DiscoveredLink]:
    """Extract recruitment URLs from XML sitemaps."""
    links: List[DiscoveredLink] = []
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError:
        return links
    for loc in root.iter():
        if not loc.tag.endswith("loc") or not loc.text:
            continue
        raw_url = loc.text.strip()
        if not any(k in raw_url.lower() for k in _RECRUIT_KEEP_KEYWORDS):
            continue
        try:
            safe_url = validate_external_url(urljoin(base_url, raw_url))
        except UnsafeURLError:
            continue
        doc_type = "pdf" if ".pdf" in safe_url.lower() else "html"
        title = safe_url.rstrip("/").rsplit("/", 1)[-1]
        links.append(DiscoveredLink(url=safe_url, title=title, document_type=doc_type))
        if len(links) >= max_items:
            break
    return links


def extract_html_notice_text(html: str) -> str:
    """Extract readable plain text from an HTML recruitment page."""
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "noscript", "nav", "footer"]):
        tag.decompose()
    main = soup.find("main") or soup.find("article") or soup.body or soup
    return "\n".join(line.strip() for line in main.get_text("\n").splitlines() if line.strip())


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

    def _record_document(
        self,
        source: Source,
        link: DiscoveredLink,
        content: bytes,
        existing_hashes: set[str],
        now_iso: str,
    ) -> Optional[Notification]:
        doc_hash = compute_sha256(content)
        with self._state_lock:
            self.fetched_pdfs[link.url] = content
            if doc_hash in existing_hashes:
                return None
            existing_hashes.add(doc_hash)
        return Notification(
            notification_id=f"{source.source_id}-{doc_hash[:12]}",
            source_id=source.source_id,
            organization=source.organization_name,
            title=link.title,
            official_notification_url=link.url,
            source_url=source.recruitment_page_url,
            document_type=link.document_type,
            document_hash=doc_hash,
            first_discovered_at=now_iso,
            last_verified_at=now_iso,
            verification_status=VerificationStatus.PAGE_DETECTED,
        )

    def check_source(
        self,
        source: Source,
        existing_hashes: set[str],
        now_iso: str,
        existing_urls: Optional[set[str]] = None,
        max_pdfs: int = 15,
    ) -> List[Notification]:
        """Check one source, returning any newly discovered notifications."""
        new_notifications: List[Notification] = []
        source.last_checked_at = now_iso
        known_urls = existing_urls or set()
        logger.info("Checking source %s (%s)", source.source_id, source.recruitment_page_url)

        try:
            page = self.client.get(source.recruitment_page_url)
            body_text = page.content.decode("utf-8", errors="replace")

            if source.scraper_type == ScraperType.RSS:
                candidates = discover_rss_links(body_text, page.url, max_items=max_pdfs)
            elif source.scraper_type == ScraperType.SITEMAP:
                candidates = discover_sitemap_links(body_text, page.url, max_items=max_pdfs)
            else:
                candidates = discover_pdf_links(body_text, page.url)[:max_pdfs]
                if len(candidates) < max_pdfs:
                    detail_pages = discover_detail_links(body_text, page.url, max_links=5)
                    for detail in detail_pages:
                        with self._state_lock:
                            if detail.url in known_urls:
                                continue
                            known_urls.add(detail.url)
                        try:
                            sub = self.client.get(detail.url)
                            sub_html = sub.content.decode("utf-8", errors="replace")
                            sub_pdfs = discover_pdf_links(sub_html, sub.url)[:3]
                            if sub_pdfs:
                                candidates.extend(sub_pdfs)
                            else:
                                plain = extract_html_notice_text(sub_html)
                                if len(plain) >= 350 and any(k in plain.lower() for k in _RECRUIT_KEEP_KEYWORDS):
                                    notif = self._record_document(
                                        source, detail, sub.content, existing_hashes, now_iso
                                    )
                                    if notif:
                                        new_notifications.append(notif)
                        except Exception as exc:
                            logger.debug("Subpage skip %s for %s: %s", detail.url, source.source_id, exc)

            for link in candidates[:max_pdfs]:
                with self._state_lock:
                    if link.url in known_urls:
                        continue
                    known_urls.add(link.url)
                try:
                    res = self.client.get(link.url)
                except Exception as exc:
                    logger.warning("Skipping doc %s for %s: %s", link.url, source.source_id, exc)
                    continue
                notif = self._record_document(source, link, res.content, existing_hashes, now_iso)
                if notif:
                    new_notifications.append(notif)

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
