"""Phase 2 unit & integration tests for source monitoring engine."""

from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

import httpx
import pytest

from backend.collectors.html_monitor import SourceMonitor, discover_pdf_links, is_source_due
from backend.collectors.http_client import SafeHttpClient
from backend.collectors.rate_limiter import DomainRateLimiter, is_allowed_by_robots
from backend.database.json_store import JsonStorageBackend
from backend.database.schemas import HealthStatus, Source
from backend.main import load_configured_sources
from backend.validators.url_guard import UnsafeURLError, compute_sha256, validate_external_url


def _make_source(source_id: str, url: str) -> Source:
    return Source(
        source_id=source_id,
        organization_name=source_id.upper(),
        official_website="https://example.gov.in",
        recruitment_page_url=url,
        organization_category="Central Government",
        state="All India",
        monitoring_frequency_hours=6,
    )


def test_ssrf_url_guard() -> None:
    assert validate_external_url("https://mpsedc.mp.gov.in/jobs") == "https://mpsedc.mp.gov.in/jobs"
    for bad in (
        "http://127.0.0.1/admin",
        "http://10.0.0.5/internal",
        "http://localhost:8080/test",
        "file:///etc/passwd",
    ):
        with pytest.raises(UnsafeURLError):
            validate_external_url(bad)


def test_rate_limiter_enforces_delay() -> None:
    now = [100.0]
    slept: list[float] = []

    def clock() -> float:
        return now[0]

    def sleeper(sec: float) -> None:
        slept.append(sec)
        now[0] += sec

    limiter = DomainRateLimiter(delay_seconds=2.0, clock=clock, sleeper=sleeper)
    assert limiter.wait("https://nic.in/a") == 0.0
    now[0] += 0.5
    assert limiter.wait("https://nic.in/b") == pytest.approx(1.5)
    assert slept == [pytest.approx(1.5)]


def test_robots_txt_policy() -> None:
    robots = "User-agent: *\nDisallow: /private/\n"
    assert is_allowed_by_robots(robots, "GovITJobsIndiaBot/1.0", "https://nic.in/jobs") is True
    assert is_allowed_by_robots(robots, "GovITJobsIndiaBot/1.0", "https://nic.in/private/a") is False


def test_discover_pdf_links_resolves_and_deduplicates() -> None:
    html = """
    <html><body>
      <a href="/notices/programmer_2026.pdf">Programmer Recruitment 2026</a>
      <a href="/notices/programmer_2026.pdf">Duplicate Link</a>
      <a href="https://127.0.0.1/bad.pdf">Unsafe</a>
      <a href="/about.html">About</a>
    </body></html>
    """
    links = discover_pdf_links(html, "https://www.nic.in/recruitments")
    assert len(links) == 1
    assert links[0].url == "https://www.nic.in/notices/programmer_2026.pdf"
    assert links[0].title == "Programmer Recruitment 2026"


def test_source_monitor_handles_all_scenarios(tmp_path: Path) -> None:
    sample_pdf = b"%PDF-1.4\nSample Recruitment Notification\n"
    current_pdf = [sample_pdf]

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if url.endswith("/robots.txt"):
            return httpx.Response(200, text="User-agent: *\nAllow: /\n")
        if url == "https://ok.gov.in/jobs":
            return httpx.Response(
                200,
                headers={"content-type": "text/html"},
                text='<a href="/notice.pdf">IT Officer Notice</a>',
            )
        if url == "https://ok.gov.in/notice.pdf":
            return httpx.Response(200, headers={"content-type": "application/pdf"}, content=current_pdf[0])
        if url == "https://empty.gov.in/jobs":
            return httpx.Response(200, headers={"content-type": "text/html"}, text="<p>No jobs</p>")
        if url == "https://missing.gov.in/jobs":
            return httpx.Response(404, text="Not Found")
        if url == "https://error500.gov.in/jobs":
            return httpx.Response(500, text="Server Error")
        if url == "https://captcha.gov.in/jobs":
            return httpx.Response(
                200,
                headers={"content-type": "text/html"},
                text='<div class="g-recaptcha">Verify you are human</div>',
            )
        raise httpx.ConnectError("Connection failed", request=request)

    client = SafeHttpClient(
        max_retries=2,
        per_domain_delay_seconds=0.0,
        resolve_dns=False,
        transport=httpx.MockTransport(handler),
        sleeper=lambda _: None,
    )
    store = JsonStorageBackend(tmp_path)
    monitor = SourceMonitor(store, client)

    sources = [
        _make_source("s-ok", "https://ok.gov.in/jobs"),
        _make_source("s-empty", "https://empty.gov.in/jobs"),
        _make_source("s-404", "https://missing.gov.in/jobs"),
        _make_source("s-500", "https://error500.gov.in/jobs"),
        _make_source("s-captcha", "https://captcha.gov.in/jobs"),
        _make_source("s-down", "https://down.gov.in/jobs"),
    ]

    summary = monitor.run(sources, force=True)
    assert summary["checked"] == 6
    assert summary["discovered"] == 1
    assert summary["failed"] == 3  # 404, 500, down

    saved_sources = {s.source_id: s for s in store.load_sources()}
    assert saved_sources["s-ok"].health_status == HealthStatus.HEALTHY
    assert saved_sources["s-empty"].health_status == HealthStatus.HEALTHY
    assert saved_sources["s-404"].health_status == HealthStatus.FAILED
    assert saved_sources["s-500"].health_status == HealthStatus.FAILED
    assert saved_sources["s-down"].health_status == HealthStatus.FAILED
    assert saved_sources["s-captcha"].health_status == HealthStatus.DEGRADED

    notifs = store.load_notifications()
    assert len(notifs) == 1
    assert notifs[0].document_hash == compute_sha256(sample_pdf)

    # Re-running with identical PDF must not create duplicate notification
    summary2 = monitor.run(sources, force=True)
    assert summary2["discovered"] == 0
    assert len(store.load_notifications()) == 1

    current_pdf[0] = b"%PDF-1.4\nUpdated Recruitment Notification\n"
    summary3 = monitor.run(sources, force=True)
    assert summary3["discovered"] == 1
    assert len(store.load_notifications()) == 2
    client.close()


def test_is_source_due() -> None:
    now = datetime(2026, 11, 27, 12, 0, tzinfo=timezone.utc)
    src = _make_source("s1", "https://ok.gov.in/jobs")
    assert is_source_due(src, now) is True
    src.last_checked_at = "2026-11-27T10:00:00+00:00"
    assert is_source_due(src, now) is False
    src.last_checked_at = "2026-11-27T05:00:00+00:00"
    assert is_source_due(src, now) is True


def test_ten_configured_sources_present_and_valid() -> None:
    sources = load_configured_sources()
    assert len(sources) >= 10
    mp_sources = [s for s in sources if s.state == "Madhya Pradesh"]
    assert len(mp_sources) >= 5


def test_configured_url_updates_override_stored_sources(tmp_path: Path) -> None:
    store = JsonStorageBackend(tmp_path)
    stale = _make_source("s1", "https://old.gov.in/jobs")
    stale.last_checked_at = "2026-11-27T01:00:00+00:00"
    store.save_sources([stale])

    def handler(request: httpx.Request) -> httpx.Response:
        if str(request.url).endswith("/robots.txt"):
            return httpx.Response(200, text="")
        return httpx.Response(200, headers={"content-type": "text/html"}, text="<p>ok</p>")

    client = SafeHttpClient(
        per_domain_delay_seconds=0.0,
        resolve_dns=False,
        transport=httpx.MockTransport(handler),
        sleeper=lambda _: None,
    )
    monitor = SourceMonitor(store, client)
    updated_cfg = _make_source("s1", "https://new.gov.in/careers")
    monitor.run([updated_cfg], force=True)

    saved = store.load_sources()[0]
    assert saved.recruitment_page_url == "https://new.gov.in/careers"
    assert saved.health_status == HealthStatus.HEALTHY
    client.close()


def test_http_client_aborts_oversized_response() -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, headers={"content-length": "99999999"}, content=b"x")

    client = SafeHttpClient(
        respect_robots_txt=False,
        per_domain_delay_seconds=0.0,
        resolve_dns=False,
        transport=httpx.MockTransport(handler),
        sleeper=lambda _: None,
    )
    with pytest.raises(ValueError, match="Content-Length exceeds"):
        client.get("https://example.gov.in/huge.pdf", max_bytes=1024)
    client.close()


def test_http_client_rejects_private_redirect_target() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if str(request.url) == "https://public.gov.in/redirect":
            return httpx.Response(302, headers={"location": "http://127.0.0.1/internal"})
        raise AssertionError(f"Unexpected request: {request.url}")

    client = SafeHttpClient(
        respect_robots_txt=False,
        per_domain_delay_seconds=0.0,
        resolve_dns=False,
        transport=httpx.MockTransport(handler),
        sleeper=lambda _: None,
    )
    with pytest.raises(UnsafeURLError):
        client.get("https://public.gov.in/redirect")
    client.close()


def test_discover_pdf_links_skips_administrative_noise() -> None:
    html = """
    <html><body>
      <a href="/Circular-Holidays-2026.pdf">Holidays</a>
      <a href="/Jobseeker_registration_flowchart.pdf">Registration Flowchart</a>
      <a href="/Written_Exam_Result_Project_Engineer.pdf">Written Examination Result for Project Engineer</a>
      <a href="/Application-Form-Walk-In.pdf">Application Form for Walk-In Interview</a>
      <a href="/advt_programmer_2026.pdf">Advertisement for Programmer</a>
    </body></html>
    """
    links = discover_pdf_links(html, "https://www.cdac.in/careers")
    assert [link.url for link in links] == ["https://www.cdac.in/advt_programmer_2026.pdf"]
