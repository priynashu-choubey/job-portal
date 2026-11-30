"""Phase 3 unit & integration tests for PDF/OCR extraction and vacancy parsing."""

from __future__ import annotations

import fitz

from backend.database.schemas import ApplicationStatus, Notification, VerificationStatus
from backend.extractors.pdf_extractor import (
    extract_document_text,
    extract_text_pdfplumber,
    extract_text_pymupdf,
    is_scanned_pdf,
)
from backend.extractors.vacancy_extractor import (
    extract_age_limit,
    extract_application_url,
    extract_dates,
    extract_description_summary,
    extract_experience,
    extract_location,
    extract_qualifications,
    extract_salary,
    extract_vacancies_count,
    extract_vacancies_from_text,
    parse_indian_date,
)
from backend.main import CONFIG_DIR
import json


def _make_pdf_bytes(lines: list[str]) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    y = 72
    for line in lines:
        page.insert_text((72, y), line, fontsize=11)
        y += 18
    data = doc.tobytes()
    doc.close()
    return data


def test_pymupdf_and_pdfplumber_extraction() -> None:
    pdf_bytes = _make_pdf_bytes([
        "MPSEDC Recruitment Notification 2026",
        "Post: Assistant Programmer",
        "Qualification: B.Tech in Computer Science or MCA",
        "Total Vacancies: 4",
        "Last Date: 25/12/2026",
    ])
    text_fitz, pages_fitz = extract_text_pymupdf(pdf_bytes)
    text_plumber, pages_plumber = extract_text_pdfplumber(pdf_bytes)
    assert pages_fitz == 1 and pages_plumber == 1
    assert "Assistant Programmer" in text_fitz
    assert "Assistant Programmer" in text_plumber
    assert is_scanned_pdf(text_fitz, pages_fitz) is False


def test_scanned_pdf_triggers_ocr_fallback() -> None:
    blank_pdf = _make_pdf_bytes([])
    result = extract_document_text(
        blank_pdf,
        ocr_fn=lambda _img: "Scanned Notice: Programmer, Bhopal, Last Date 15-12-2026",
    )
    assert result.is_scanned is True
    assert result.method == "ocr"
    assert "Programmer" in result.text


def test_field_extractors_and_no_fabrication() -> None:
    assert parse_indian_date("25/12/2026") == "2026-12-25"
    assert parse_indian_date("5 December 2026") == "2026-12-05"
    assert parse_indian_date("invalid") is None

    sample = """
    Notification Date: 01-11-2026
    Post Name: Software Engineer
    Qualification: B.Tech / MCA in Computer Science or Information Technology
    Total Vacancies: 5
    Salary: Rs. 45,000 - Rs. 60,000 per month
    Age Limit: Maximum 35 years
    Place of Posting: Indore, Madhya Pradesh
    Opening Date: 05/11/2026
    Last Date: 30 November 2026
    """
    dates = extract_dates(sample)
    assert dates["notification_date"] == "2026-11-01"
    assert dates["application_start_date"] == "2026-11-05"
    assert dates["application_end_date"] == "2026-11-30"

    keywords_cfg = json.loads((CONFIG_DIR / "keywords.json").read_text(encoding="utf-8"))
    quals, degrees, branches = extract_qualifications(sample, keywords_cfg)
    assert "B.Tech" in degrees and "MCA" in degrees
    assert "Computer Science" in branches and "Information Technology" in branches
    assert len(quals) >= 4

    sal_min, sal_max, sal_desc = extract_salary(sample)
    assert sal_min == 45000 and sal_max == 60000 and "45,000" in sal_desc
    assert "35 years" in extract_age_limit(sample)
    assert extract_vacancies_count(sample) == 5

    loc, state, district = extract_location(sample)
    assert state == "Madhya Pradesh" and district == "Indore" and "Indore" in loc

    # Missing fields must remain None / empty, never fabricated
    minimal = "Post: Programmer\nAge Limit: limit as on closing date\nVacancies 2026"
    assert extract_age_limit(minimal) == ""
    assert extract_vacancies_count(minimal) is None
    assert extract_dates(minimal) == {
        "notification_date": None,
        "application_start_date": None,
        "application_end_date": None,
    }
    assert extract_salary(minimal) == (None, None, "")
    assert extract_vacancies_count(minimal) is None


def test_end_to_end_pdf_to_validated_vacancy() -> None:
    pdf_bytes = _make_pdf_bytes([
        "MPSEDC Recruitment",
        "Post: Assistant Programmer",
        "Qualification: B.Tech Computer Science",
        "Total Vacancies: 3",
        "Salary: Rs. 50,000 - 70,000",
        "Location: Bhopal",
        "Last Date: 20/12/2026",
    ])
    doc_res = extract_document_text(pdf_bytes)
    notif = Notification(
        notification_id="mpsedc-2026-01",
        source_id="mpsedc-mp",
        organization="MPSEDC",
        title="Assistant Programmer Recruitment",
        official_notification_url="https://mpsedc.mp.gov.in/ap.pdf",
        source_url="https://mpsedc.mp.gov.in/recruitments",
        document_hash="hash1234567890",
        first_discovered_at="2026-11-27T10:00:00+00:00",
    )
    keywords_cfg = json.loads((CONFIG_DIR / "keywords.json").read_text(encoding="utf-8"))
    vacancies = extract_vacancies_from_text(
        doc_res.text, notif, "State Government", keywords_cfg
    )
    assert len(vacancies) == 1
    vac = vacancies[0]
    assert vac.post_name == "Assistant Programmer"
    assert vac.vacancies_count == 3
    assert vac.salary_min == 50000 and vac.salary_max == 70000
    assert vac.application_end_date == "2026-12-20"
    assert vac.state == "Madhya Pradesh" and vac.district == "Bhopal"
    assert vac.official_notification_url == "https://mpsedc.mp.gov.in/ap.pdf"


def test_extended_dates_details_and_non_recruitment_guard() -> None:
    assert parse_indian_date("22nd November 2026") == "2026-11-22"
    assert parse_indian_date("15.12.2026") == "2026-12-15"

    rich_text = """
    Notification Date: 01.11.2026
    Post Name: System Analyst
    Experience Required: 3 years in Linux and PostgreSQL administration
    Apply Online: https://apply.mpsedc.mp.gov.in/portal
    Last Date for Submission of Online Application:
    15.12.2026
    """
    dates = extract_dates(rich_text)
    assert dates["notification_date"] == "2026-11-01"
    assert dates["application_end_date"] == "2026-12-15"
    assert "3 years" in extract_experience(rich_text)
    assert extract_application_url(rich_text, "https://mpsedc.mp.gov.in/ad.pdf") == "https://apply.mpsedc.mp.gov.in/portal"
    assert "System Analyst" in extract_description_summary(rich_text)

    closed_notif = Notification(
        notification_id="mpsedc-old-1",
        source_id="mpsedc-mp",
        organization="MPSEDC",
        title="System Analyst Notice",
        official_notification_url="https://mpsedc.mp.gov.in/ad.pdf",
        source_url="https://mpsedc.mp.gov.in/jobs",
        document_hash="h1",
        first_discovered_at="2025-01-01T10:00:00+00:00",
    )
    keywords_cfg = json.loads((CONFIG_DIR / "keywords.json").read_text(encoding="utf-8"))
    closed_vacs = extract_vacancies_from_text(
        "Post Name: System Analyst\nLast Date: 10.01.2025\nQualification: MCA",
        closed_notif,
        "State Government",
        keywords_cfg,
    )
    assert len(closed_vacs) == 1
    assert closed_vacs[0].application_status == ApplicationStatus.CLOSED
    assert closed_vacs[0].verification_status == VerificationStatus.EXPIRED

    noise_notif = Notification(
        notification_id="cdac-noise-1",
        source_id="cdac-india",
        organization="C-DAC",
        title="Written Examination Result for Project Engineer",
        official_notification_url="https://cdac.in/Written_Exam_Result.pdf",
        source_url="https://cdac.in/careers",
        document_hash="h2",
        first_discovered_at="2026-11-27T10:00:00+00:00",
    )
    assert extract_vacancies_from_text("Project Engineer result", noise_notif, "Autonomous", keywords_cfg) == []
