"""URL validation (SSRF protection) and content hashing utilities."""

from __future__ import annotations

import hashlib
import ipaddress
import socket
from urllib.parse import urlparse


class UnsafeURLError(ValueError):
    """Raised when a URL is malformed or targets a restricted network."""


def compute_sha256(content: bytes) -> str:
    """Return the hex SHA-256 digest for raw bytes."""
    return hashlib.sha256(content).hexdigest()


def _is_restricted_ip(ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def validate_external_url(url: str, resolve_dns: bool = False) -> str:
    """Validate that a URL is HTTP/HTTPS and does not target local/private hosts."""
    parsed = urlparse(url.strip())
    if parsed.scheme not in ("http", "https"):
        raise UnsafeURLError(f"Unsupported URL scheme: {parsed.scheme!r}")
    host = (parsed.hostname or "").strip().lower()
    if not host:
        raise UnsafeURLError("URL is missing a hostname")
    if host in ("localhost", "localhost.localdomain") or host.endswith(".local"):
        raise UnsafeURLError(f"Restricted local hostname: {host}")

    try:
        parsed_ip = ipaddress.ip_address(host)
    except ValueError:
        parsed_ip = None

    if parsed_ip is not None and _is_restricted_ip(parsed_ip):
        raise UnsafeURLError(f"Restricted IP address: {host}")

    if resolve_dns:
        try:
            for info in socket.getaddrinfo(host, None):
                addr = ipaddress.ip_address(info[4][0])
                if _is_restricted_ip(addr):
                    raise UnsafeURLError(f"Hostname {host} resolves to restricted IP {addr}")
        except socket.gaierror as exc:
            raise UnsafeURLError(f"DNS resolution failed for {host}: {exc}") from exc

    return parsed.geturl()
