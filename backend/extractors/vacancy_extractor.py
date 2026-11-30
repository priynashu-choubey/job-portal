"""Rule-based recruitment field extraction without inventing missing values."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple

from backend.database.schemas import (
    ApplicationStatus,
    ITRelevance,
    Notification,
    Vacancy,
    VerificationStatus,
)

_MONTHS = (
    "jan|january|feb|february|mar|march|apr|april|may|jun|june|"
    "jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december"
)

_DATE_PATTERNS = [
    r"\b\d{4}-\d{2}-\d{2}\b",
    r"\b\d{1,2}[/-]\d{1,2}[/-]\d{4}\b",
    rf"\b\d{{1,2}}\s+(?:{_MONTHS})\s+\d{{4}}\b",
]

_MP_DISTRICTS = (
    "Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain", "Rewa", "Sagar",
    "Satna", "Dewas", "Ratlam", "Chhindwara", "Katni", "Singrauli", "Vidisha",
)


def parse_indian_date(raw: str) -> Optional[str]:
    """Normalize common Indian date strings to ISO 8601 (YYYY-MM-DD)."""
    cleaned = re.sub(r"\s+", " ", raw.strip())
    for fmt in (
        "%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d %B %Y", "%d %b %Y",
    ):
        try:
            return datetime.strptime(cleaned, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def _find_labeled_date(text: str, label_pattern: str) -> Optional[str]:
    date_union = "|".join(_DATE_PATTERNS)
    pattern = rf"(?:{label_pattern})[^\n\r:]*[:\-]?\s*({date_union})"
    match = re.search(pattern, text, flags=re.IGNORECASE)
    return parse_indian_date(match.group(1)) if match else None


def extract_dates(text: str) -> Dict[str, Optional[str]]:
    """Extract notification, application start, and application end dates."""
    return {
        "notification_date": _find_labeled_date(
            text, r"notification\s*date|dated|date\s*of\s*issue"
        ),
        "application_start_date": _find_labeled_date(
            text, r"start\s*date|opening\s*date|commencement|apply\s*from"
        ),
        "application_end_date": _find_labeled_date(
            text, r"last\s*date|closing\s*date|end\s*date|deadline|apply\s*till|up\s*to"
        ),
    }


def extract_qualifications(
    text: str, keywords_cfg: Dict
) -> Tuple[List[str], List[str], List[str]]:
    """Return (qualifications, eligible_degrees, eligible_branches) found in text."""
    degrees = [
        d for d in keywords_cfg.get("eligible_degrees", [])
        if re.search(rf"\b{re.escape(d)}(?=\W|$)", text, flags=re.IGNORECASE)
    ]
    branches = [
        b for b in keywords_cfg.get("eligible_branches", [])
        if re.search(rf"\b{re.escape(b)}\b", text, flags=re.IGNORECASE)
    ]
    combined = list(dict.fromkeys(degrees + branches))
    return combined, degrees, branches


def extract_salary(text: str) -> Tuple[Optional[int], Optional[int], str]:
    """Extract salary_min, salary_max, and salary_description when specified."""
    range_match = re.search(
        r"(?:rs\.?|inr|₹)\s*([\d,]{4,})\s*(?:-|to|–)\s*(?:rs\.?|inr|₹)?\s*([\d,]{4,})",
        text,
        flags=re.IGNORECASE,
    )
    if range_match:
        low = int(range_match.group(1).replace(",", ""))
        high = int(range_match.group(2).replace(",", ""))
        return min(low, high), max(low, high), range_match.group(0).strip()

    single_match = re.search(
        r"(?:salary|remuneration|stipend|consolidated\s*pay|pay\s*scale)[^\n\r]*?(?:rs\.?|inr|₹)\s*([\d,]{4,})",
        text,
        flags=re.IGNORECASE,
    )
    if single_match:
        val = int(single_match.group(1).replace(",", ""))
        return val, val, single_match.group(0).strip()

    level_match = re.search(r"pay\s*(?:level|matrix)\s*[-:]?\s*\d+", text, flags=re.IGNORECASE)
    if level_match:
        return None, None, level_match.group(0).strip()

    return None, None, ""


def extract_age_limit(text: str) -> str:
    """Extract age limit text when an explicit numeric age is mentioned."""
    match = re.search(
        r"(?:age\s*limit|maximum\s*age|upper\s*age)[^\n\r:]{0,25}[:\-]?\s*([^\n\r]{3,60})",
        text,
        flags=re.IGNORECASE,
    )
    if not match:
        return ""
    candidate = match.group(1).strip(" .")
    if not re.search(r"\b(?:1[89]|[2-6]\d)\b", candidate):
        return ""
    return candidate


def extract_vacancies_count(text: str) -> Optional[int]:
    """Extract integer vacancy count when specified, ignoring year numbers."""
    match = re.search(
        r"(?:total\s*vacancies|no\.?\s*of\s*posts?|vacancies|number\s*of\s*vacancies)\s*[:\-]?\s*(\d{1,4})\b",
        text,
        flags=re.IGNORECASE,
    )
    if match:
        val = int(match.group(1))
        if 2020 <= val <= 2035:
            return None
        return val if val >= 1 else None
    return None


def extract_location(text: str, default_state: str = "") -> Tuple[str, str, str]:
    """Extract (job_location, state, district) from text."""
    district = ""
    for dist in _MP_DISTRICTS:
        if re.search(rf"\b{re.escape(dist)}\b", text, flags=re.IGNORECASE):
            district = dist
            break

    state = default_state
    if "madhya pradesh" in text.lower() or district:
        state = "Madhya Pradesh"

    loc_match = re.search(
        r"(?:job\s*location|place\s*of\s*posting|location)\s*[:\-]\s*([^\n\r]{2,60})",
        text,
        flags=re.IGNORECASE,
    )
    location = loc_match.group(1).strip(" .") if loc_match else (district or state)
    return location, state, district


def extract_designations(text: str, keywords_cfg: Dict) -> List[str]:
    """Identify matching job designations from configured list, longest-first."""
    titles = sorted(
        keywords_cfg.get("high_relevance_designations", []),
        key=len,
        reverse=True,
    )
    found: List[str] = []
    for title in titles:
        if any(title.lower() in existing.lower() for existing in found):
            continue
        if re.search(rf"\b{re.escape(title)}\b", text, flags=re.IGNORECASE):
            found.append(title)
    return found


def _resolve_fallback_title(text: str, notif_title: str, pdf_url: str) -> str:
    """Pick a meaningful post title when no configured designation matched."""
    post_match = re.search(
        r"(?:name\s*of\s*(?:the\s*)?post|post\s*name|position)\s*[:\-]\s*([^\n\r]{3,90})",
        text,
        flags=re.IGNORECASE,
    )
    if post_match:
        return post_match.group(1).strip(" .")
    lower = notif_title.lower()
    if any(noise in lower for noise in ("click here", "view detailed", "view the detailed", "download")):
        slug = pdf_url.rsplit("/", 1)[-1].split("?")[0]
        cleaned = re.sub(r"\.pdf$", "", slug, flags=re.IGNORECASE)
        cleaned = re.sub(r"[-_]+", " ", cleaned).strip()
        if cleaned:
            return cleaned
    return notif_title


def extract_vacancies_from_text(
    text: str,
    notification: Notification,
    organization_category: str,
    keywords_cfg: Dict,
    default_state: str = "",
) -> List[Vacancy]:
    """Build validated Vacancy records from extracted document text."""
    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    dates = extract_dates(text)
    quals, degrees, branches = extract_qualifications(text, keywords_cfg)
    sal_min, sal_max, sal_desc = extract_salary(text)
    age_limit = extract_age_limit(text)
    vac_count = extract_vacancies_count(text)
    location, state, district = extract_location(text, default_state=default_state)
    designations = extract_designations(text, keywords_cfg) or [
        _resolve_fallback_title(text, notification.title, notification.official_notification_url)
    ]

    vacancies: List[Vacancy] = []
    for idx, post in enumerate(designations, start=1):
        vacancies.append(
            Vacancy(
                vacancy_id=f"{notification.notification_id}-v{idx}",
                notification_id=notification.notification_id,
                organization=notification.organization,
                organization_category=organization_category,
                post_name=post,
                job_location=location,
                state=state,
                district=district,
                qualification=quals,
                eligible_degrees=degrees,
                eligible_branches=branches,
                age_limit=age_limit,
                salary_min=sal_min,
                salary_max=sal_max,
                salary_description=sal_desc,
                vacancies_count=vac_count,
                application_start_date=dates["application_start_date"],
                application_end_date=dates["application_end_date"],
                notification_date=dates["notification_date"],
                official_notification_url=notification.official_notification_url,
                source_url=notification.source_url,
                document_hash=notification.document_hash,
                it_relevance=ITRelevance.LOW,
                verification_status=VerificationStatus.AWAITING_VERIFICATION,
                application_status=ApplicationStatus.UNKNOWN,
                first_discovered_at=notification.first_discovered_at,
                last_updated_at=now_iso,
            )
        )
    return vacancies
