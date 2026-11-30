"""Phase 1 unit tests: schemas, JSON storage, logging, and CLI validation."""

from __future__ import annotations

from pathlib import Path

import pytest
from pydantic import ValidationError

from backend.database.json_store import JsonStorageBackend
from backend.database.schemas import (
    ApplicationStatus,
    EmploymentType,
    ITRelevance,
    Notification,
    Organization,
    Source,
    Vacancy,
    VerificationStatus,
)
from backend.logger import get_logger
from backend.main import validate_project


def _sample_vacancy() -> Vacancy:
    return Vacancy(
        vacancy_id="vac-001",
        notification_id="notif-001",
        organization="MPSEDC",
        organization_category="State Government",
        post_name="Assistant Programmer",
        employment_type=EmploymentType.CONTRACTUAL,
        state="Madhya Pradesh",
        qualification=["B.Tech CS", "MCA"],
        eligible_degrees=["B.Tech", "MCA"],
        eligible_branches=["Computer Science", "Information Technology"],
        salary_min=None,
        salary_max=None,
        vacancies_count=2,
        application_start_date="2026-11-01",
        application_end_date="2026-11-30",
        notification_date="2026-10-30",
        official_notification_url="https://mpsedc.mp.gov.in/notice.pdf",
        source_url="https://mpsedc.mp.gov.in/recruitments",
        document_hash="abc123sha256",
        it_relevance=ITRelevance.HIGH,
        verification_status=VerificationStatus.VERIFIED,
        application_status=ApplicationStatus.OPEN,
        first_discovered_at="2026-11-01T10:00:00",
        last_updated_at="2026-11-01T10:00:00",
    )


def test_vacancy_schema_valid_and_nulls() -> None:
    vac = _sample_vacancy()
    assert vac.salary_min is None
    assert vac.vacancies_count == 2
    assert vac.employment_type == EmploymentType.CONTRACTUAL


def test_vacancy_schema_rejects_bad_url_and_date() -> None:
    with pytest.raises(ValidationError):
        Vacancy(
            **{
                **_sample_vacancy().model_dump(),
                "official_notification_url": "ftp://invalid.example.com",
            }
        )
    with pytest.raises(ValidationError):
        Vacancy(
            **{
                **_sample_vacancy().model_dump(),
                "application_end_date": "30-11-2026",
            }
        )


def test_json_storage_round_trip(tmp_path: Path) -> None:
    store = JsonStorageBackend(tmp_path)

    org = Organization(
        organization_id="org-mpsedc",
        name="Madhya Pradesh State Electronics Development Corporation",
        short_name="MPSEDC",
        category="State Government",
        state="Madhya Pradesh",
        official_website="https://mpsedc.mp.gov.in",
        is_mp_focused=True,
    )
    src = Source(
        source_id="src-mpsedc",
        organization_name="MPSEDC",
        official_website="https://mpsedc.mp.gov.in",
        recruitment_page_url="https://mpsedc.mp.gov.in/recruitments",
        organization_category="State Government",
        state="Madhya Pradesh",
    )
    notif = Notification(
        notification_id="notif-001",
        source_id="src-mpsedc",
        organization="MPSEDC",
        title="Assistant Programmer Recruitment 2026",
        official_notification_url="https://mpsedc.mp.gov.in/notice.pdf",
        source_url="https://mpsedc.mp.gov.in/recruitments",
        document_hash="abc123sha256",
        first_discovered_at="2026-11-01T10:00:00",
    )
    vac = _sample_vacancy()

    store.save_organizations([org])
    store.save_sources([src])
    store.save_notifications([notif])
    store.save_vacancies([vac])

    assert len(store.load_organizations()) == 1
    assert len(store.load_sources()) == 1
    assert len(store.load_notifications()) == 1
    assert store.load_vacancies()[0].post_name == "Assistant Programmer"


def test_json_storage_corrupted_file_raises(tmp_path: Path) -> None:
    (tmp_path / "vacancies.json").write_text("{bad json", encoding="utf-8")
    store = JsonStorageBackend(tmp_path)
    with pytest.raises(ValueError):
        store.load_vacancies()


def test_logger_writes_to_file(tmp_path: Path) -> None:
    log_path = tmp_path / "test.log"
    logger = get_logger("govit.test_logger", log_file=log_path)
    logger.info("phase 1 test log entry")
    for h in logger.handlers:
        h.flush()
    assert log_path.exists()
    assert "phase 1 test log entry" in log_path.read_text(encoding="utf-8")


def test_project_config_and_data_valid() -> None:
    assert validate_project() is True
