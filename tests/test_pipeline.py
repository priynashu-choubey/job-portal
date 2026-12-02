"""End-to-end integration test for the full pipeline."""

from __future__ import annotations

import json
from pathlib import Path

import fitz
import httpx

from backend.collectors.http_client import SafeHttpClient
from backend.database.json_store import JsonStorageBackend
from backend.database.schemas import EmploymentType, ITRelevance, Source
from backend.main import CONFIG_DIR
from backend.pipeline import run_full_pipeline


def _make_pdf(lines: list[str]) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    y = 72
    for line in lines:
        page.insert_text((72, y), line, fontsize=11)
        y += 18
    data = doc.tobytes()
    doc.close()
    return data


def test_full_pipeline_crawl_extract_classify_and_dedup(tmp_path: Path) -> None:
    it_pdf = _make_pdf([
        "MPSEDC Recruitment Notification",
        "Post: Assistant Programmer",
        "Qualification: B.Tech Computer Science or MCA",
        "Engagement on contractual basis for 2 years",
        "Total Vacancies: 2",
        "Location: Bhopal, Madhya Pradesh",
        "Last Date: 31/12/2026",
    ])
    non_it_pdf = _make_pdf([
        "General Administration Notice",
        "Post: Lower Division Clerk",
        "Qualification: 12th Pass with basic computer knowledge",
    ])

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if url.endswith("/robots.txt"):
            return httpx.Response(200, text="User-agent: *\nAllow: /\n")
        if url == "https://mpsedc.mp.gov.in/recruitments":
            return httpx.Response(
                200,
                headers={"content-type": "text/html"},
                text=(
                    '<a href="/it_notice.pdf">Assistant Programmer</a>'
                    '<a href="/clerk_notice.pdf">Clerk Notice</a>'
                ),
            )
        if url == "https://mpsedc.mp.gov.in/it_notice.pdf":
            return httpx.Response(200, headers={"content-type": "application/pdf"}, content=it_pdf)
        if url == "https://mpsedc.mp.gov.in/clerk_notice.pdf":
            return httpx.Response(200, headers={"content-type": "application/pdf"}, content=non_it_pdf)
        return httpx.Response(404)

    keywords_cfg = json.loads((CONFIG_DIR / "keywords.json").read_text(encoding="utf-8"))
    classifications_cfg = json.loads(
        (CONFIG_DIR / "classifications.json").read_text(encoding="utf-8")
    )
    source = Source(
        source_id="mpsedc-mp",
        organization_name="MPSEDC",
        official_website="https://mpsedc.mp.gov.in",
        recruitment_page_url="https://mpsedc.mp.gov.in/recruitments",
        organization_category="State Government",
        state="Madhya Pradesh",
    )

    store = JsonStorageBackend(tmp_path / "data")
    client = SafeHttpClient(
        per_domain_delay_seconds=0.0,
        resolve_dns=False,
        transport=httpx.MockTransport(handler),
        sleeper=lambda _: None,
    )

    summary = run_full_pipeline(
        storage=store,
        client=client,
        configured_sources=[source],
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        force=True,
    )
    assert summary["discovered"] == 2
    assert summary["vacancies_added"] == 1  # Clerk filtered out

    vacancies = store.load_vacancies()
    assert len(vacancies) == 1
    assert vacancies[0].post_name == "Assistant Programmer"
    assert vacancies[0].it_relevance == ITRelevance.HIGH
    assert vacancies[0].employment_type == EmploymentType.CONTRACTUAL
    assert vacancies[0].state == "Madhya Pradesh"

    # Re-run must not duplicate
    summary2 = run_full_pipeline(
        storage=store,
        client=client,
        configured_sources=[source],
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        force=True,
    )
    assert summary2["vacancies_added"] == 0
    assert summary2["total_vacancies"] == 1

    # Reprocess mode must refresh extracted fields cleanly without duplicating
    re_summary = run_full_pipeline(
        storage=store,
        client=client,
        configured_sources=[source],
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        force=True,
        reprocess=True,
    )
    assert re_summary["reprocessed_notifications"] == 2
    assert re_summary["total_vacancies"] == 1
    assert store.load_vacancies()[0].application_end_date == "2026-12-31"
    assert len(store.load_organizations()) == 1
    notifs = {n.official_notification_url: n for n in store.load_notifications()}
    assert notifs["https://mpsedc.mp.gov.in/it_notice.pdf"].extraction_status == "extracted"
    assert notifs["https://mpsedc.mp.gov.in/clerk_notice.pdf"].extraction_status == "non_it"
    client.close()


def test_corrigendum_extension_and_html_detail_notice(tmp_path: Path) -> None:
    orig_pdf = _make_pdf([
        "MPSEDC Recruitment",
        "Post: Software Engineer",
        "Qualification: B.Tech Computer Science",
        "Application Fee: Rs. 500",
        "Selection Process: Written test and interview",
        "Last Date: 10/12/2026",
    ])
    corr_pdf = _make_pdf([
        "CORRIGENDUM",
        "Extension of Last Date for Software Engineer Recruitment.",
        "Last date extended up to 28/12/2026.",
    ])
    other_pdf = _make_pdf([
        "MPSEDC Recruitment",
        "Post: Network Engineer",
        "Qualification: B.Tech Computer Science",
        "Last Date: 15/12/2026",
    ])

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if url.endswith("/robots.txt"):
            return httpx.Response(200, text="User-agent: *\nAllow: /\n")
        if url == "https://mpsedc.mp.gov.in/recruitments":
            return httpx.Response(
                200,
                headers={"content-type": "text/html"},
                text=(
                    '<a href="/se_orig.pdf">Software Engineer</a>'
                    '<a href="/network_orig.pdf">Network Engineer</a>'
                    '<a href="/se_corr.pdf">Corrigendum Date Extended</a>'
                    '<a href="/programmer-opening">Programmer Opening 2026</a>'
                ),
            )
        if url == "https://mpsedc.mp.gov.in/se_orig.pdf":
            return httpx.Response(200, headers={"content-type": "application/pdf"}, content=orig_pdf)
        if url == "https://mpsedc.mp.gov.in/se_corr.pdf":
            return httpx.Response(200, headers={"content-type": "application/pdf"}, content=corr_pdf)
        if url == "https://mpsedc.mp.gov.in/network_orig.pdf":
            return httpx.Response(200, headers={"content-type": "application/pdf"}, content=other_pdf)
        if url == "https://mpsedc.mp.gov.in/programmer-opening":
            return httpx.Response(
                200,
                headers={"content-type": "text/html"},
                text=(
                    "<html><body><main><h1>MPSEDC Recruitment Notification</h1>"
                    "<p>Post Name: Programmer on contractual basis for 2 years in Bhopal. "
                    "Qualification: MCA or B.Tech in Information Technology required. "
                    "Salary: Rs. 55,000 per month. Application Fee: Nil. "
                    "Selection Process: Technical Interview. "
                    "Last Date: 29/12/2026. Apply online via official recruitment portal.</p>"
                    "<p>Additional eligibility details: candidates must hold valid degree certificates "
                    "from AICTE/UGC recognized universities in India.</p></main></body></html>"
                ),
            )
        return httpx.Response(404)

    keywords_cfg = json.loads((CONFIG_DIR / "keywords.json").read_text(encoding="utf-8"))
    classifications_cfg = json.loads(
        (CONFIG_DIR / "classifications.json").read_text(encoding="utf-8")
    )
    source = Source(
        source_id="mpsedc-mp",
        organization_name="MPSEDC",
        official_website="https://mpsedc.mp.gov.in",
        recruitment_page_url="https://mpsedc.mp.gov.in/recruitments",
        organization_category="State Government",
        state="Madhya Pradesh",
    )
    store = JsonStorageBackend(tmp_path / "data")
    client = SafeHttpClient(
        per_domain_delay_seconds=0.0,
        resolve_dns=False,
        transport=httpx.MockTransport(handler),
        sleeper=lambda _: None,
    )

    summary = run_full_pipeline(
        storage=store,
        client=client,
        configured_sources=[source],
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        force=True,
    )
    assert summary["updates_linked"] == 1
    assert summary["total_vacancies"] == 3
    vacs = {v.post_name: v for v in store.load_vacancies()}
    assert vacs["Software Engineer"].application_end_date == "2026-12-28"
    assert vacs["Network Engineer"].application_end_date == "2026-12-15"
    assert vacs["Software Engineer"].application_fee == "Rs. 500"
    assert vacs["Programmer"].document_hash
    updates = store.load_updates()
    assert len(updates) == 1
    assert updates[0].extended_end_date == "2026-12-28"
    assert updates[0].related_notification_id == vacs["Software Engineer"].notification_id
    client.close()
