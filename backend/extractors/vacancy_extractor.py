"""Rule-based recruitment field extraction without inventing missing values."""

from __future__ import annotations

import re
from datetime import date, datetime, timezone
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
    r"\b\d{1,2}[./-]\d{1,2}[./-]\d{4}\b",
    rf"\b\d{{1,2}}(?:st|nd|rd|th)?\s+(?:{_MONTHS})\s*,?\s*\d{{4}}\b",
]

_MP_DISTRICTS = (
    "Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain", "Rewa", "Sagar",
    "Satna", "Dewas", "Ratlam", "Chhindwara", "Katni", "Singrauli", "Vidisha",
)

_NON_RECRUITMENT_DOC_RE = re.compile(
    r"(?:written\s+exam(?:ination)?\s+result|list\s+of\s+(?:selected|shortlisted)\s+candidates|"
    r"application\s+form\b|application\s+format\b|interview\s+application|"
    r"circular[\s_-]+holidays|holiday\s+list|registration\s+flowchart|"
    r"model\s+career\s+center|syllabus\b|admit\s+card|answer\s+key|"
    r"authori[sz]ed\s+signatory|final\s+selection|provisional\s+list|"
    r"user[\s_-]*manual|sb[\s_-]*collect|making\s+payment|"
    r"document\s+verification|rejected\s+list|submission\s+of\s+bid|"
    r"tender\b|notice\s+inviting\s+tender|request\s+for\s+proposal)",
    flags=re.IGNORECASE,
)

_CORRIGENDUM_RE = re.compile(
    r"\b(?:corrigendum|addendum|date\s+extended|extension\s+of\s+(?:last|closing)\s+date|"
    r"deadline\s+extended|cancellation\s+notice)\b",
    flags=re.IGNORECASE,
)

_NON_JOB_CORRIGENDUM_RE = re.compile(
    r"\b(?:bid|tender|rfp|quotation|procurement|vendor|forest\s+watcher)\b",
    flags=re.IGNORECASE,
)

_RECRUITMENT_SIGNAL_RE = re.compile(
    r"\b(?:recruit(?:ment)?|vacanc(?:y|ies)|advt|advertisement|application|"
    r"apply|walk[\s\-]*in|salary|remuneration|stipend|pay\s*level|"
    r"last\s*date|closing\s*date|eligible|engagement\s+of|apprentice)\b",
    flags=re.IGNORECASE,
)


def parse_indian_date(raw: str) -> Optional[str]:
    """Normalize common Indian date strings to ISO 8601 (YYYY-MM-DD)."""
    cleaned = re.sub(r"\b(\d{1,2})(?:st|nd|rd|th)\b", r"\1", raw.strip(), flags=re.IGNORECASE)
    cleaned = cleaned.replace(",", " ")
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    for fmt in (
        "%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y", "%d %B %Y", "%d %b %Y",
    ):
        try:
            return datetime.strptime(cleaned, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def _find_labeled_date(text: str, label_pattern: str) -> Optional[str]:
    date_union = "|".join(_DATE_PATTERNS)
    time_prefix = r"(?:up\s*to\s*\d{1,2}[:.]\d{2}\s*(?:hrs?|hours|am|pm)?\s*(?:on\s*)?)?"
    pattern = (
        rf"(?:{label_pattern})[^\n\r:]{{0,65}}(?:\r?\n[^\n\r]{{0,30}})?[:\-]?\s*"
        rf"{time_prefix}({date_union})"
    )
    match = re.search(pattern, text, flags=re.IGNORECASE)
    return parse_indian_date(match.group(1)) if match else None


def extract_dates(text: str) -> Dict[str, Optional[str]]:
    """Extract notification, application start, and application end dates."""
    return {
        "notification_date": _find_labeled_date(
            text, r"notification\s*date|date\s*of\s*(?:issue|publication|advt)|dated"
        ),
        "application_start_date": _find_labeled_date(
            text, r"start\s*date|opening\s*date|commencement|apply\s*from"
        ),
        "application_end_date": _find_labeled_date(
            text,
            r"last\s*date(?:\s*(?:of|for|to)\s*(?:submission|applying|apply|receipt|online\s*application))?"
            r"|closing\s*(?:date|on)|end\s*date|deadline|valid\s*till"
            r"|submit(?:ted)?\s*(?:on\s+or\s+)?before|apply\s*(?:till|up\s*to|on\s*or\s*before)"
            r"|walk[\s\-]*in(?:\s*interview)?\s*(?:date|on)",
        ),
    }


def detect_corrigendum_extension(text: str, title: str = "") -> Tuple[bool, Optional[str]]:
    """Detect whether notice is a corrigendum/extension and return any extended end date."""
    combined = f"{title}\n{text[:1500]}"
    if _NON_JOB_CORRIGENDUM_RE.search(combined):
        return False, None
    is_corr = bool(_CORRIGENDUM_RE.search(combined))
    if not is_corr:
        return False, None
    ext = _find_labeled_date(
        text,
        r"extended\s*(?:up\s*to|till|to)|revised\s*(?:last|closing)\s*date|last\s*date|closing\s*date",
    )
    return True, ext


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


def extract_experience(text: str) -> str:
    """Extract explicit post-qualification experience requirement when present."""
    match = re.search(
        r"(?:experience(?:\s*required)?|post[\s\-]*qualification\s*experience)[^\n\r:]{0,20}[:\-]\s*([^\n\r]{3,80})",
        text,
        flags=re.IGNORECASE,
    )
    if match:
        candidate = re.sub(r"\s+", " ", match.group(1)).strip(" .")
        if re.search(r"\b(?:\d+|fresher|nil|essential)\b", candidate, flags=re.IGNORECASE):
            return candidate
    inline = re.search(
        r"\bminimum\s+\d+\s*(?:\+\s*)?(?:years?|yrs?)\s+(?:of\s+)?(?:relevant\s+|post[\s\-]*qualification\s+)?experience\b",
        text,
        flags=re.IGNORECASE,
    )
    return inline.group(0).strip() if inline else ""


def extract_application_url(text: str, official_pdf_url: str) -> str:
    """Extract explicit online application URL when distinct from the PDF URL."""
    match = re.search(
        r"(?:apply\s*online|application\s*(?:link|portal)|online\s*registration)[^\n\r]{0,40}?(https?://[^\s<>\"')\]]+)",
        text,
        flags=re.IGNORECASE,
    )
    if not match:
        return ""
    candidate = match.group(1).rstrip(".,;:")
    return "" if candidate == official_pdf_url else candidate


def extract_description_summary(text: str, max_chars: int = 480) -> str:
    """Extract a clean plain-text excerpt from the notice without fabricating prose."""
    cleaned = re.sub(r"\s+", " ", text).strip()
    if len(cleaned) < 20:
        return ""
    if len(cleaned) <= max_chars:
        return cleaned
    clipped = cleaned[:max_chars].rsplit(" ", 1)[0].rstrip(" ,;:-")
    return f"{clipped}…"


def extract_vacancies_count(text: str) -> Optional[int]:
    """Extract integer vacancy count when specified, ignoring year numbers."""
    match = re.search(
        r"(?:total\s*vacancies|no\.?\s*of\s*posts?|vacancies|number\s*of\s*vacancies|posts)\s*[:\-]?\s*(\d{1,4})\b",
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


def _clean_slug_title(raw: str) -> str:
    cleaned = re.sub(r"[_]+", " ", raw)
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" -.")
    return cleaned


def extract_application_fee(text: str) -> str:
    """Extract explicit application fee summary when mentioned."""
    match = re.search(
        r"(?:application\s*fee|examination\s*fee|fee\s*payable)[^\n\r:]{0,25}[:\-]?\s*([^\n\r]{3,90})",
        text,
        flags=re.IGNORECASE,
    )
    if match:
        val = re.sub(r"\s+", " ", match.group(1)).strip(" .")
        if re.search(r"(?:rs\.?|inr|₹|\d+|nil|exempt|no\s+fee)", val, flags=re.IGNORECASE):
            return val
    return ""


def extract_selection_process(text: str) -> str:
    """Extract explicit selection methodology when present."""
    match = re.search(
        r"(?:selection\s*process|mode\s*of\s*selection|method\s*of\s*selection)[^\n\r:]{0,25}[:\-]?\s*([^\n\r]{4,110})",
        text,
        flags=re.IGNORECASE,
    )
    if match:
        return re.sub(r"\s+", " ", match.group(1)).strip(" .")
    return ""


def _is_noisy_title(candidate: str) -> bool:
    clean = re.sub(r"[^a-zA-Z0-9]+", " ", candidate).strip().lower()
    if len(clean) < 4:
        return True
    bad = {
        "name", "s no", "sr no", "read more", "view more", "click here",
        "details", "vacancy details", "notification", "mca", "bca", "b tech", "m tech",
    }
    if clean in bad or candidate.lstrip().startswith((",", ".", ":", "-", "/")):
        return True
    return False


def _resolve_fallback_title(text: str, notif_title: str, pdf_url: str) -> str:
    """Pick a meaningful post title when no configured designation matched."""
    post_match = re.search(
        r"(?:name\s*of\s*(?:the\s*)?post|post\s*name)\s*[:\-]\s*([^\n\r]{4,90})"
        r"|\b(?:engagement\s+of|recruitment\s+(?:of|for))\s+([A-Za-z][^\n\r]{4,85})",
        text,
        flags=re.IGNORECASE,
    )
    if post_match:
        raw_cap = (post_match.group(1) or post_match.group(2) or "").strip(" .:-”\"")
        cleaned_cap = re.sub(r"\s+", " ", raw_cap)
        if not _is_noisy_title(cleaned_cap):
            return cleaned_cap

    lower = notif_title.lower().strip()
    noisy_anchor = any(
        noise in lower
        for noise in ("click here", "view detailed", "view the detailed", "download", "read more", "view more", "vacancy details")
    )
    cleaned_notif = _clean_slug_title(notif_title)
    if not noisy_anchor and not _is_noisy_title(cleaned_notif):
        return cleaned_notif

    slug = pdf_url.rsplit("/", 1)[-1].split("?")[0]
    cleaned = re.sub(r"\.pdf$", "", slug, flags=re.IGNORECASE)
    cleaned = re.sub(r"[-_]+", " ", cleaned).strip()
    return cleaned or cleaned_notif or "Recruitment Notice"


def _derive_application_status(end_date_iso: Optional[str]) -> ApplicationStatus:
    if not end_date_iso:
        return ApplicationStatus.UNKNOWN
    try:
        end_dt = date.fromisoformat(end_date_iso)
    except ValueError:
        return ApplicationStatus.UNKNOWN
    return ApplicationStatus.CLOSED if end_dt < datetime.now(timezone.utc).date() else ApplicationStatus.OPEN


def is_non_recruitment_document(notif_title: str, pdf_url: str) -> bool:
    """Return True if the notification title or URL is clearly not a job opening notice."""
    combined = f"{notif_title} {pdf_url}"
    return bool(_NON_RECRUITMENT_DOC_RE.search(combined))


def extract_vacancies_from_text(
    text: str,
    notification: Notification,
    organization_category: str,
    keywords_cfg: Dict,
    default_state: str = "",
) -> List[Vacancy]:
    """Build validated Vacancy records from extracted document text."""
    if is_non_recruitment_document(notification.title, notification.official_notification_url):
        return []
    if not _RECRUITMENT_SIGNAL_RE.search(f"{notification.title}\n{text}"):
        return []

    now_iso = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    dates = extract_dates(text)
    quals, degrees, branches = extract_qualifications(text, keywords_cfg)
    sal_min, sal_max, sal_desc = extract_salary(text)
    age_limit = extract_age_limit(text)
    experience = extract_experience(text)
    app_fee = extract_application_fee(text)
    sel_proc = extract_selection_process(text)
    app_url = extract_application_url(text, notification.official_notification_url)
    summary = extract_description_summary(text)
    vac_count = extract_vacancies_count(text)
    location, state, district = extract_location(text, default_state=default_state)
    designations = extract_designations(text, keywords_cfg) or [
        _resolve_fallback_title(text, notification.title, notification.official_notification_url)
    ]

    app_status = _derive_application_status(dates["application_end_date"])
    ver_status = (
        VerificationStatus.EXPIRED
        if app_status == ApplicationStatus.CLOSED
        else VerificationStatus.AWAITING_VERIFICATION
    )

    vacancies: List[Vacancy] = []
    for idx, post in enumerate(designations, start=1):
        vacancies.append(
            Vacancy(
                vacancy_id=f"{notification.notification_id}-v{idx}",
                notification_id=notification.notification_id,
                organization=notification.organization,
                organization_category=organization_category,
                post_name=post,
                job_description=summary,
                employer=notification.organization,
                job_location=location,
                state=state,
                district=district,
                qualification=quals,
                eligible_degrees=degrees,
                eligible_branches=branches,
                experience_required=experience,
                age_limit=age_limit,
                application_fee=app_fee,
                selection_process=sel_proc,
                salary_min=sal_min,
                salary_max=sal_max,
                salary_description=sal_desc,
                vacancies_count=vac_count,
                application_start_date=dates["application_start_date"],
                application_end_date=dates["application_end_date"],
                notification_date=dates["notification_date"] or notification.notification_date,
                application_url=app_url,
                official_notification_url=notification.official_notification_url,
                source_url=notification.source_url,
                document_hash=notification.document_hash,
                it_relevance=ITRelevance.LOW,
                verification_status=ver_status,
                application_status=app_status,
                first_discovered_at=notification.first_discovered_at,
                last_updated_at=now_iso,
            )
        )
    return vacancies
