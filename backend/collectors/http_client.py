"""Safe HTTP client with retries, rate limiting, and restriction detection."""

from __future__ import annotations

import threading
import time
from dataclasses import dataclass
from typing import Callable, Optional
from urllib.parse import urljoin

import httpx

from backend.collectors.rate_limiter import DomainRateLimiter, is_allowed_by_robots
from backend.logger import get_logger
from backend.validators.url_guard import validate_external_url

logger = get_logger("govit.http")

CAPTCHA_MARKERS = (
    "g-recaptcha",
    "h-captcha",
    "cf-turnstile",
    "verify you are human",
    "enter captcha",
)


class AccessRestrictedError(RuntimeError):
    """Raised when a site blocks automated access or presents a CAPTCHA."""


@dataclass
class FetchResult:
    url: str
    status_code: int
    content: bytes
    content_type: str


class SafeHttpClient:
    """HTTPX wrapper enforcing SSRF checks, rate limits, retries, and policies."""

    def __init__(
        self,
        timeout_seconds: float = 20.0,
        max_retries: int = 3,
        backoff_factor: float = 1.5,
        per_domain_delay_seconds: float = 2.0,
        user_agent: str = "GovITJobsIndiaBot/1.0",
        respect_robots_txt: bool = True,
        resolve_dns: bool = True,
        max_redirects: int = 5,
        transport: Optional[httpx.BaseTransport] = None,
        sleeper: Callable[[float], None] = time.sleep,
    ) -> None:
        self.max_retries = max(1, max_retries)
        self.backoff_factor = backoff_factor
        self.user_agent = user_agent
        self.respect_robots_txt = respect_robots_txt
        self.resolve_dns = resolve_dns
        self.max_redirects = max(0, max_redirects)
        self._sleeper = sleeper
        self._rate_limiter = DomainRateLimiter(
            delay_seconds=per_domain_delay_seconds, sleeper=sleeper
        )
        self._robots_cache: dict[str, str] = {}
        self._robots_lock = threading.Lock()
        self._client = httpx.Client(
            timeout=httpx.Timeout(timeout_seconds, connect=min(10.0, timeout_seconds)),
            headers={
                "User-Agent": user_agent,
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf,*/*;q=0.8",
                "Accept-Language": "en-IN,en-US;q=0.9,en;q=0.8",
            },
            follow_redirects=False,
            transport=transport,
        )

    def close(self) -> None:
        self._client.close()

    def _check_robots(self, url: str) -> None:
        if not self.respect_robots_txt:
            return
        parsed = httpx.URL(url)
        origin = f"{parsed.scheme}://{parsed.host}"
        with self._robots_lock:
            if origin not in self._robots_cache:
                try:
                    resp = self._client.get(f"{origin}/robots.txt")
                    self._robots_cache[origin] = resp.text if resp.status_code == 200 else ""
                except httpx.HTTPError:
                    self._robots_cache[origin] = ""
            robots_txt = self._robots_cache[origin]
        if not is_allowed_by_robots(robots_txt, self.user_agent, url):
            raise AccessRestrictedError(f"Disallowed by robots.txt: {url}")

    def get(self, url: str, max_bytes: int = 10_485_760) -> FetchResult:
        """Fetch a URL safely with retries on transient errors and a size cap."""
        safe_url = validate_external_url(url, resolve_dns=self.resolve_dns)
        self._check_robots(safe_url)

        last_exc: Optional[Exception] = None
        for attempt in range(1, self.max_retries + 1):
            try:
                current_url = safe_url
                redirects = 0
                while True:
                    self._rate_limiter.wait(current_url)
                    with self._client.stream("GET", current_url) as resp:
                        if resp.status_code in (301, 302, 303, 307, 308):
                            location = resp.headers.get("location")
                            if not location:
                                raise httpx.HTTPStatusError(
                                    f"Redirect without Location header for {current_url}",
                                    request=resp.request,
                                    response=resp,
                                )
                            if redirects >= self.max_redirects:
                                raise httpx.TooManyRedirects(
                                    f"Too many redirects for {safe_url}", request=resp.request
                                )
                            current_url = validate_external_url(
                                urljoin(str(resp.url), location), resolve_dns=self.resolve_dns
                            )
                            self._check_robots(current_url)
                            redirects += 1
                            continue

                        if resp.status_code in (401, 403):
                            raise AccessRestrictedError(
                                f"Access restricted (HTTP {resp.status_code}) for {current_url}"
                            )
                        if resp.status_code == 404:
                            resp.raise_for_status()
                        if resp.status_code >= 500:
                            raise httpx.HTTPStatusError(
                                f"Server error {resp.status_code}",
                                request=resp.request,
                                response=resp,
                            )
                        resp.raise_for_status()
                        content_len = resp.headers.get("content-length")
                        if content_len and content_len.isdigit() and int(content_len) > max_bytes:
                            raise ValueError(f"Content-Length exceeds {max_bytes} bytes for {current_url}")

                        chunks: list[bytes] = []
                        total = 0
                        for chunk in resp.iter_bytes():
                            total += len(chunk)
                            if total > max_bytes:
                                raise ValueError(f"Response exceeds {max_bytes} bytes for {current_url}")
                            chunks.append(chunk)
                        body = b"".join(chunks)

                        ctype = resp.headers.get("content-type", "").lower()
                        if "text/html" in ctype:
                            body_lower = body.decode("utf-8", errors="replace").lower()
                            if any(marker in body_lower for marker in CAPTCHA_MARKERS):
                                raise AccessRestrictedError(f"CAPTCHA detected at {current_url}")
                        return FetchResult(
                            url=str(resp.url),
                            status_code=resp.status_code,
                            content=body,
                            content_type=ctype,
                        )
            except (AccessRestrictedError, httpx.HTTPStatusError) as exc:
                if isinstance(exc, AccessRestrictedError) or (
                    isinstance(exc, httpx.HTTPStatusError)
                    and exc.response.status_code < 500
                ):
                    raise
                last_exc = exc
            except httpx.HTTPError as exc:
                last_exc = exc

            if attempt < self.max_retries:
                delay = self.backoff_factor ** (attempt - 1)
                logger.warning("Retry %d/%d for %s after %s", attempt, self.max_retries, safe_url, last_exc)
                self._sleeper(delay)

        raise RuntimeError(f"Failed to fetch {safe_url} after {self.max_retries} attempts: {last_exc}")
