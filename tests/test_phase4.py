"""Phase 4 tests for CS/IT relevance and employment type classification."""

from __future__ import annotations

import json

from backend.classifiers.employment_classifier import classify_employment
from backend.classifiers.it_classifier import classify_it_relevance
from backend.classifiers.pipeline import classify_vacancy
from backend.database.schemas import EmploymentType, ITRelevance, Vacancy
from backend.main import CONFIG_DIR


def _load_configs():
    keywords = json.loads((CONFIG_DIR / "keywords.json").read_text(encoding="utf-8"))
    classifications = json.loads(
        (CONFIG_DIR / "classifications.json").read_text(encoding="utf-8")
    )
    return keywords, classifications


def test_it_relevance_high_medium_low_and_irrelevant() -> None:
    kw, clf = _load_configs()

    # HIGH: clear CS/IT designation + degree
    rel, is_it = classify_it_relevance(
        post_name="Software Engineer",
        department="IT Cell",
        job_description="Develop web applications in Python and SQL.",
        qualification=["B.Tech Computer Science", "MCA"],
        eligible_degrees=["B.Tech", "MCA"],
        eligible_branches=["Computer Science"],
        keywords_cfg=kw,
        classifications_cfg=clf,
    )
    assert rel == ITRelevance.HIGH and is_it is True

    # HIGH: diploma / BCA / MSc IT
    rel2, is_it2 = classify_it_relevance(
        post_name="Technical Officer",
        department="",
        job_description="Candidates with PGDCA or BCA may apply.",
        qualification=["BCA", "PGDCA"],
        eligible_degrees=["BCA"],
        eligible_branches=[],
        keywords_cfg=kw,
        classifications_cfg=clf,
    )
    assert rel2 == ITRelevance.HIGH and is_it2 is True

    # MEDIUM: general post with IT responsibilities
    rel3, is_it3 = classify_it_relevance(
        post_name="Young Professional",
        department="",
        job_description="Responsible for database administration and Linux servers.",
        qualification=["Any Graduate"],
        eligible_degrees=[],
        eligible_branches=[],
        keywords_cfg=kw,
        classifications_cfg=clf,
    )
    assert rel3 == ITRelevance.MEDIUM and is_it3 is True

    # LOW / irrelevant: general clerk with basic computer knowledge
    rel4, is_it4 = classify_it_relevance(
        post_name="Lower Division Clerk",
        department="Administration",
        job_description="Basic computer knowledge required for typing.",
        qualification=["12th Pass"],
        eligible_degrees=[],
        eligible_branches=[],
        keywords_cfg=kw,
        classifications_cfg=clf,
    )
    assert rel4 == ITRelevance.LOW and is_it4 is False


def test_employment_classification_all_categories() -> None:
    _, clf = _load_configs()

    assert (
        classify_employment("Engagement on contractual basis for 2 years", "State Government", clf).employment_type
        == EmploymentType.CONTRACTUAL
    )
    outsourced = classify_employment(
        "Outsourced manpower deployed through ABC Staffing Services",
        "State Government",
        clf,
    )
    assert outsourced.employment_type == EmploymentType.OUTSOURCED
    assert "ABC Staffing Services" in outsourced.staffing_agency

    assert (
        classify_employment("Purely project-based position under Smart City", "State Government", clf).employment_type
        == EmploymentType.PROJECT_BASED
    )
    assert (
        classify_employment("Regular basis recruitment in Pay Level 10", "Central Government", clf).employment_type
        == EmploymentType.PERMANENT
    )
    assert (
        classify_employment("Regular basis recruitment in Pay Level E2", "PSU", clf).employment_type
        == EmploymentType.PSU_REGULAR
    )
    assert (
        classify_employment("Graduate Apprenticeship under NATS", "PSU", clf).employment_type
        == EmploymentType.APPRENTICESHIP
    )
    assert (
        classify_employment("Purely temporary engagement", "University", clf).employment_type
        == EmploymentType.TEMPORARY
    )
    assert (
        classify_employment("Applications invited for Programmer", "State Government", clf).employment_type
        == EmploymentType.UNCLASSIFIED
    )


def test_configurable_rules_and_pipeline() -> None:
    kw, clf = _load_configs()
    kw["high_relevance_designations"].append("Blockchain Architect")

    vac = Vacancy(
        vacancy_id="v1",
        notification_id="n1",
        organization="MPSEDC",
        organization_category="State Government",
        post_name="Blockchain Architect",
        official_notification_url="https://mpsedc.mp.gov.in/n1.pdf",
        source_url="https://mpsedc.mp.gov.in/jobs",
        document_hash="hash1",
        first_discovered_at="2026-11-27T10:00:00",
        last_updated_at="2026-11-27T10:00:00",
    )
    updated, is_it = classify_vacancy(
        vac,
        "Recruitment for Blockchain Architect on contractual basis for 1 year.",
        kw,
        clf,
    )
    assert is_it is True
    assert updated.it_relevance == ITRelevance.HIGH
    assert updated.employment_type == EmploymentType.CONTRACTUAL


def test_project_and_contractual_beat_boilerplate_internship_mentions() -> None:
    _, clf = _load_configs()
    res_project = classify_employment(
        "Walk-in for Project Engineer on project basis. Note: Internship period will not be counted as experience.",
        "Autonomous",
        clf,
    )
    assert res_project.employment_type == EmploymentType.PROJECT_BASED

    res_walkin = classify_employment(
        "Walk-In interview for Software Developer. Past internship does not qualify as work experience.",
        "PSU",
        clf,
    )
    assert res_walkin.employment_type == EmploymentType.CONTRACTUAL
