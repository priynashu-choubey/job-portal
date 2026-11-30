"""End-to-end pipeline: source monitor -> PDF/OCR extraction -> classification -> storage."""

from __future__ import annotations

from typing import Dict, List, Optional, Tuple

from backend.classifiers.pipeline import classify_vacancy
from backend.collectors.html_monitor import SourceMonitor
from backend.collectors.http_client import SafeHttpClient
from backend.database.base import StorageBackend
from backend.database.schemas import Notification, Source, Vacancy
from backend.extractors.pdf_extractor import extract_document_text
from backend.extractors.vacancy_extractor import (
    extract_vacancies_from_text,
    is_non_recruitment_document,
)
from backend.logger import get_logger

logger = get_logger("govit.pipeline")


def _extract_for_notifications(
    notifications: List[Notification],
    sources_by_id: Dict[str, Source],
    existing_vacancies: List[Vacancy],
    client: SafeHttpClient,
    keywords_cfg: Dict,
    classifications_cfg: Dict,
    pdf_cache: Optional[Dict[str, bytes]] = None,
    reprocess: bool = False,
) -> Tuple[List[Vacancy], set[str]]:
    """Extract and classify CS/IT vacancies, returning (extracted_vacancies, handled_notif_ids)."""
    processed_notif_ids = {v.notification_id for v in existing_vacancies}
    extracted: List[Vacancy] = []
    handled_ids: set[str] = set()
    cache = pdf_cache or {}

    for notif in notifications:
        if not reprocess and notif.notification_id in processed_notif_ids:
            continue
        if is_non_recruitment_document(notif.title, notif.official_notification_url):
            handled_ids.add(notif.notification_id)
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
            handled_ids.add(notif.notification_id)
            for cand in candidates:
                classified, is_it = classify_vacancy(
                    cand, doc.text, keywords_cfg, classifications_cfg
                )
                if is_it:
                    extracted.append(classified)
        except Exception as exc:
            logger.warning(
                "Failed to extract notification %s: %s", notif.notification_id, exc
            )

    return extracted, handled_ids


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
    extracted, _ = _extract_for_notifications(
        notifications=notifications,
        sources_by_id=sources_by_id,
        existing_vacancies=existing_vacancies,
        client=client,
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        pdf_cache=pdf_cache,
        reprocess=False,
    )
    return extracted


def reprocess_stored_notifications(
    storage: StorageBackend,
    client: SafeHttpClient,
    configured_sources: List[Source],
    keywords_cfg: Dict,
    classifications_cfg: Dict,
    pdf_cache: Optional[Dict[str, bytes]] = None,
) -> Dict[str, int]:
    """Re-extract and re-classify vacancies for stored notifications cleanly."""
    notifications = storage.load_notifications()
    existing_vacancies = storage.load_vacancies()
    sources_by_id = {s.source_id: s for s in configured_sources}

    extracted, handled_ids = _extract_for_notifications(
        notifications=notifications,
        sources_by_id=sources_by_id,
        existing_vacancies=existing_vacancies,
        client=client,
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        pdf_cache=pdf_cache,
        reprocess=True,
    )
    retained = [v for v in existing_vacancies if v.notification_id not in handled_ids]
    updated = retained + extracted
    if handled_ids:
        storage.save_vacancies(updated)

    return {
        "reprocessed_notifications": len(handled_ids),
        "vacancies_extracted": len(extracted),
        "total_vacancies": len(updated),
    }


def run_full_pipeline(
    storage: StorageBackend,
    client: SafeHttpClient,
    configured_sources: List[Source],
    keywords_cfg: Dict,
    classifications_cfg: Dict,
    force: bool = False,
    reprocess: bool = False,
) -> Dict[str, int]:
    """Run crawl, extraction, classification, and save validated vacancies."""
    monitor = SourceMonitor(storage, client)
    crawl_summary = monitor.run(configured_sources, force=force)

    if reprocess:
        re_summary = reprocess_stored_notifications(
            storage=storage,
            client=client,
            configured_sources=configured_sources,
            keywords_cfg=keywords_cfg,
            classifications_cfg=classifications_cfg,
            pdf_cache=monitor.fetched_pdfs,
        )
        return {**crawl_summary, **re_summary}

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
