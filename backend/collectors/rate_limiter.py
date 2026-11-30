"""Per-domain rate limiting and robots.txt policy checks."""

from __future__ import annotations

import threading
import time
from typing import Callable, Dict
from urllib.parse import urlparse
from urllib.robotparser import RobotFileParser


class DomainRateLimiter:
    """Thread-safe minimum delay between consecutive requests to the same domain."""

    def __init__(
        self,
        delay_seconds: float = 2.0,
        clock: Callable[[], float] = time.monotonic,
        sleeper: Callable[[float], None] = time.sleep,
    ) -> None:
        self.delay_seconds = max(0.0, delay_seconds)
        self._clock = clock
        self._sleeper = sleeper
        self._last_request: Dict[str, float] = {}
        self._lock = threading.Lock()

    def wait(self, url: str) -> float:
        """Sleep if needed to respect per-domain rate limit; return slept seconds."""
        domain = (urlparse(url).hostname or "").lower()
        with self._lock:
            now = self._clock()
            slept = 0.0
            if domain in self._last_request and self.delay_seconds > 0:
                elapsed = now - self._last_request[domain]
                if elapsed < self.delay_seconds:
                    slept = self.delay_seconds - elapsed
                    self._sleeper(slept)
            self._last_request[domain] = self._clock()
            return slept


def is_allowed_by_robots(robots_txt: str, user_agent: str, url: str) -> bool:
    """Check whether robots.txt content permits fetching the given URL."""
    if not robots_txt.strip():
        return True
    parser = RobotFileParser()
    parser.parse(robots_txt.splitlines())
    return parser.can_fetch(user_agent, url)
