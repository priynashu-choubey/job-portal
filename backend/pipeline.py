"""End-to-end pipeline: source monitor -> PDF/OCR extraction -> classification -> storage."""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Dict, List, Optional, Tuple

from backend.classifiers.pipeline import classify_vacancy
from backend.collectors.html_monitor import SourceMonitor, extract_html_notice_text
from backend.collectors.http_client import SafeHttpClient
from backend.database.base import StorageBackend
from backend.database.schemas import (
    ApplicationStatus,
    Notification,
    Organization,
    Source,
    Vacancy,
    VacancyUpdate,
    VerificationStatus,
)
from backend.extractors.pdf_extractor import extract_document_text
from backend.extractors.vacancy_extractor import (
    detect_corrigendum_extension,
    extract_vacancies_from_text,
    is_non_recruitment_document,
)
from backend.logger import get_logger

logger = get_logger("govit.pipeline")


def _extract_raw_text(notif: Notification, raw_bytes: bytes) -> str:
    if notif.document_type == "html":
        return extract_html_notice_text(raw_bytes.decode("utf-8", errors="replace"))
    return extract_document_text(raw_bytes).text


def _sync_organizations(storage: StorageBackend, configured_sources: List[Source]) -> None:
    if not configured_sources:
        return
    orgs = [
        Organization(
            organization_id=s.source_id,
            name=s.organization_name,
            category=s.organization_category,
            state=s.state,
            official_website=s.official_website,
            is_mp_focused=(s.state == "Madhya Pradesh"),
        )
        for s in configured_sources
    ]
    storage.save_organizations(orgs)


def _expire_stale_vacancies(vacancies: List[Vacancy]) -> Tuple[List[Vacancy], int]:
    today = datetime.now(timezone.utc).date()
    expired_count = 0
    updated: List[Vacancy] = []
    for vac in vacancies:
        if vac.application_end_date and vac.application_status != ApplicationStatus.CLOSED:
            try:
                if date.fromisoformat(vac.application_end_date) < today:
                    vac = vac.model_copy(
                        update={
                            "application_status": ApplicationStatus.CLOSED,
                            "verification_status": VerificationStatus.EXPIRED,
                        }
                    )
                    expired_count += 1
            except ValueError:
                pass
        updated.append(vac)
    return updated, expired_count


def _apply_corrigenda(
    new_updates: List[VacancyUpdate],
    vacancies: List[Vacancy],
    storage: StorageBackend,
) -> List[Vacancy]:
    if not new_updates:
        return vacancies
    existing_updates = {u.update_id: u for u in storage.load_updates()}
    for upd in new_updates:
        existing_updates[upd.update_id] = upd
    storage.save_updates(list(existing_updates.values()))

    ext_by_notification = {
        u.related_notification_id: u
        for u in new_updates
        if u.extended_end_date and u.related_notification_id
    }
    if not ext_by_notification:
        return vacancies
    refreshed: List[Vacancy] = []
    for vac in vacancies:
        upd = ext_by_notification.get(vac.notification_id)
        if upd and upd.extended_end_date:
            if not vac.application_end_date or upd.extended_end_date > vac.application_end_date:
                vac = vac.model_copy(
                    update={
                        "application_end_date": upd.extended_end_date,
                        "application_status": ApplicationStatus.OPEN,
                        "verification_status": VerificationStatus.UPDATED,
                    }
                )
        refreshed.append(vac)
    return refreshed


def _match_related_notification_id(
    organization: str,
    source_id: str,
    text: str,
    vacancies: List[Vacancy],
) -> Optional[str]:
    """Return a single matching vacancy notification ID, or None when ambiguous."""
    combined = text.lower()
    matches = {
        vacancy.notification_id
        for vacancy in vacancies
        if vacancy.organization == organization
        and vacancy.notification_id.startswith(f"{source_id}-")
        and vacancy.post_name.lower() in combined
    }
    return next(iter(matches)) if len(matches) == 1 else None


def _extract_for_notifications(
    notifications: List[Notification],
    sources_by_id: Dict[str, Source],
    existing_vacancies: List[Vacancy],
    client: SafeHttpClient,
    keywords_cfg: Dict,
    classifications_cfg: Dict,
    pdf_cache: Optional[Dict[str, bytes]] = None,
    reprocess: bool = False,
) -> Tuple[List[Vacancy], set[str], List[VacancyUpdate], bool]:
    """Extract and classify CS/IT vacancies, returning (vacancies, handled_ids, updates, notifs_mutated)."""
    processed_notif_ids = {v.notification_id for v in existing_vacancies}
    extracted: List[Vacancy] = []
    handled_ids: set[str] = set()
    updates: List[VacancyUpdate] = []
    notifs_mutated = False
    cache = pdf_cache or {}

    for idx, notif in enumerate(notifications):
        if not reprocess and (
            notif.notification_id in processed_notif_ids
            or notif.extraction_status in ("non_it", "non_recruitment", "corrigendum")
        ):
            continue
        if is_non_recruitment_document(notif.title, notif.official_notification_url):
            handled_ids.add(notif.notification_id)
            if notif.extraction_status != "non_recruitment":
                notifications[idx] = notif.model_copy(update={"extraction_status": "non_recruitment"})
                notifs_mutated = True
            continue

        source = sources_by_id.get(notif.source_id)
        org_category = source.organization_category if source else "Government"
        default_state = source.state if source else ""

        try:
            raw_bytes = cache.get(notif.official_notification_url)
            if raw_bytes is None:
                raw_bytes = client.get(notif.official_notification_url).content
            doc_text = _extract_raw_text(notif, raw_bytes)

            is_corr, ext_date = detect_corrigendum_extension(doc_text, notif.title)
            if is_corr:
                related_notification_id = _match_related_notification_id(
                    organization=notif.organization,
                    source_id=notif.source_id,
                    text=f"{notif.title}\n{doc_text}",
                    vacancies=existing_vacancies + extracted,
                )
                updates.append(
                    VacancyUpdate(
                        update_id=f"upd-{notif.notification_id}",
                        notification_id=notif.notification_id,
                        source_id=notif.source_id,
                        organization=notif.organization,
                        title=notif.title,
                        update_type="extension" if ext_date else "corrigendum",
                        official_notification_url=notif.official_notification_url,
                        related_notification_id=related_notification_id,
                        extended_end_date=ext_date,
                        detected_at=notif.first_discovered_at,
                    )
                )
                notifications[idx] = notif.model_copy(
                    update={
                        "extraction_status": "corrigendum",
                        "update_type": "extension" if ext_date else "corrigendum",
                        "verification_status": VerificationStatus.UPDATED,
                    }
                )
                notifs_mutated = True
                continue

            candidates = extract_vacancies_from_text(
                text=doc_text,
                notification=notif,
                organization_category=org_category,
                keywords_cfg=keywords_cfg,
                default_state=default_state,
            )
            handled_ids.add(notif.notification_id)
            matched_here = 0
            for cand in candidates:
                classified, is_it = classify_vacancy(
                    cand, doc_text, keywords_cfg, classifications_cfg
                )
                if is_it:
                    extracted.append(classified)
                    matched_here += 1

            status = "extracted" if matched_here > 0 else "non_it"
            ver_status = (
                VerificationStatus.AWAITING_VERIFICATION
                if matched_here > 0
                else notif.verification_status
            )
            if notif.extraction_status != status or notif.verification_status != ver_status:
                notifications[idx] = notif.model_copy(
                    update={"extraction_status": status, "verification_status": ver_status}
                )
                notifs_mutated = True
        except Exception as exc:
            logger.warning(
                "Failed to extract notification %s: %s", notif.notification_id, exc
            )
            if notif.extraction_status != "error":
                notifications[idx] = notif.model_copy(update={"extraction_status": "error"})
                notifs_mutated = True

    return extracted, handled_ids, updates, notifs_mutated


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
    extracted, _, _, _ = _extract_for_notifications(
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
    _sync_organizations(storage, configured_sources)

    extracted, handled_ids, updates, notifs_mutated = _extract_for_notifications(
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
    merged = _apply_corrigenda(updates, retained + extracted, storage)
    merged, expired_count = _expire_stale_vacancies(merged)
    if handled_ids or expired_count or updates:
        storage.save_vacancies(merged)
    if notifs_mutated:
        storage.save_notifications(notifications)

    return {
        "reprocessed_notifications": len(handled_ids),
        "vacancies_extracted": len(extracted),
        "updates_linked": len(updates),
        "expired_marked": expired_count,
        "total_vacancies": len(merged),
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
    _sync_organizations(storage, configured_sources)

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

    added, _, updates, notifs_mutated = _extract_for_notifications(
        notifications=notifications,
        sources_by_id=sources_by_id,
        existing_vacancies=existing_vacancies,
        client=client,
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        pdf_cache=monitor.fetched_pdfs,
        reprocess=False,
    )
    merged = _apply_corrigenda(updates, existing_vacancies + added, storage)
    merged, expired_count = _expire_stale_vacancies(merged)
    if added or expired_count or updates:
        storage.save_vacancies(merged)
    if notifs_mutated:
        storage.save_notifications(notifications)

    return {
        **crawl_summary,
        "vacancies_added": len(added),
        "updates_linked": len(updates),
        "expired_marked": expired_count,
        "total_vacancies": len(merged),
    }
