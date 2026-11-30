"""End-to-end pipeline: source monitor -> PDF/OCR extraction -> classification -> storage."""

from __future__ import annotations

from pathlib import Path
from typing import Dict, List, Optional

from backend.classifiers.pipeline import classify_vacancy
from backend.collectors.html_monitor import SourceMonitor
from backend.collectors.http_client import SafeHttpClient
from backend.database.base import StorageBackend
from backend.database.schemas import Notification, Source, Vacancy
from backend.extractors.pdf_extractor import extract_document_text
from backend.extractors.vacancy_extractor import extract_vacancies_from_text
from backend.logger import get_logger

logger = get_logger("govit.pipeline")


def process_notifications(
    notifications: List[Notification],
    sources_by_id: Dict[str, Source],
    existing_vacancies: List[Vacancy],
    client: SafeHttpClient,
    keywords_cfg: Dict,
    classifications_cfg: Dict,
    pdf_cache: Optional[Dict[str, bytes]] = None,
) -> List[Vacancy]:
    """Extract and classify CS/IT vacancies for notifications not yet processed."""
    processed_notif_ids = {v.notification_id for v in existing_vacancies}
    new_vacancies: List[Vacancy] = []
    cache = pdf_cache or {}

    for notif in notifications:
        if notif.notification_id in processed_notif_ids:
            continue
        source = sources_by_id.get(notif.source_id)
        org_category = source.organization_category if source else "Government"
        default_state = source.state if source else ""

        try:
            pdf_bytes = cache.get(notif.official_notification_url)
            if pdf_bytes is None:
                pdf_bytes = client.get(notif.official_notification_url).content
            doc = extract_document_text(pdf_bytes)
            candidates = extract_vacancies_from_text(
                text=doc.text,
                notification=notif,
                organization_category=org_category,
                keywords_cfg=keywords_cfg,
                default_state=default_state,
            )
            for cand in candidates:
                classified, is_it = classify_vacancy(
                    cand, doc.text, keywords_cfg, classifications_cfg
                )
                if is_it:
                    new_vacancies.append(classified)
        except Exception as exc:
            logger.warning(
                "Failed to extract notification %s: %s", notif.notification_id, exc
            )

    return new_vacancies


def run_full_pipeline(
    storage: StorageBackend,
    client: SafeHttpClient,
    configured_sources: List[Source],
    keywords_cfg: Dict,
    classifications_cfg: Dict,
    force: bool = False,
) -> Dict[str, int]:
    """Run crawl, extraction, classification, and save validated vacancies."""
    monitor = SourceMonitor(storage, client)
    crawl_summary = monitor.run(configured_sources, force=force)

    notifications = storage.load_notifications()
    existing_vacancies = storage.load_vacancies()
    sources_by_id = {s.source_id: s for s in configured_sources}

    added = process_notifications(
        notifications=notifications,
        sources_by_id=sources_by_id,
        existing_vacancies=existing_vacancies,
        client=client,
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        pdf_cache=monitor.fetched_pdfs,
    )
    if added:
        storage.save_vacancies(existing_vacancies + added)

    return {
        **crawl_summary,
        "vacancies_added": len(added),
        "total_vacancies": len(existing_vacancies) + len(added),
    }
