"""Pydantic data schemas for GovIT Jobs India."""

from __future__ import annotations

from datetime import date, datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


class MonitoringPriority(str, Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class ScraperType(str, Enum):
    HTML = "html"
    PDF_LIST = "pdf_list"
    RSS = "rss"
    SITEMAP = "sitemap"
    JS_RENDERED = "js_rendered"
    CUSTOM = "custom"


class HealthStatus(str, Enum):
    HEALTHY = "healthy"
    DEGRADED = "degraded"
    FAILED = "failed"
    UNKNOWN = "unknown"


class EmploymentType(str, Enum):
    PERMANENT = "Permanent Government Job"
    PSU_REGULAR = "Regular PSU Job"
    CONTRACTUAL = "Contractual Job"
    OUTSOURCED = "Outsourced Job"
    PROJECT_BASED = "Project-Based Job"
    TEMPORARY = "Temporary Job"
    APPRENTICESHIP = "Apprenticeship / Internship"
    UNCLASSIFIED = "Unclassified / Needs Verification"


class ITRelevance(str, Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class VerificationStatus(str, Enum):
    VERIFIED = "Official notification verified"
    PAGE_DETECTED = "Official recruitment page detected"
    AWAITING_VERIFICATION = "Extracted details awaiting verification"
    NEEDS_REVIEW = "Needs manual review"
    UPDATED = "Updated notification available"
    CANCELLED = "Cancelled"
    EXPIRED = "Expired"


class ApplicationStatus(str, Enum):
    OPEN = "open"
    UPCOMING = "upcoming"
    CLOSED = "closed"
    CANCELLED = "cancelled"
    UNKNOWN = "unknown"


def _validate_iso_date(value: Optional[str]) -> Optional[str]:
    """Validate ISO 8601 date (YYYY-MM-DD) or datetime string when provided."""
    if value is None or value == "":
        return None
    try:
        date.fromisoformat(value)
        return value
    except ValueError:
        datetime.fromisoformat(value.replace("Z", "+00:00"))
        return value


class Organization(BaseModel):
    organization_id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    short_name: Optional[str] = None
    category: str = Field(..., min_length=1)
    state: str = Field(default="All India")
    official_website: str = Field(..., pattern=r"^https?://")
    is_mp_focused: bool = False


class Source(BaseModel):
    source_id: str = Field(..., min_length=1)
    organization_name: str = Field(..., min_length=1)
    official_website: str = Field(..., pattern=r"^https?://")
    recruitment_page_url: str = Field(..., pattern=r"^https?://")
    organization_category: str = Field(..., min_length=1)
    state: str = Field(default="All India")
    monitoring_priority: MonitoringPriority = MonitoringPriority.MEDIUM
    monitoring_frequency_hours: int = Field(default=24, ge=1)
    scraper_type: ScraperType = ScraperType.HTML
    enabled: bool = True
    last_checked_at: Optional[str] = None
    last_successful_check_at: Optional[str] = None
    last_detected_change_at: Optional[str] = None
    health_status: HealthStatus = HealthStatus.UNKNOWN
    error_message: Optional[str] = None

    @field_validator(
        "last_checked_at",
        "last_successful_check_at",
        "last_detected_change_at",
    )
    @classmethod
    def check_timestamps(cls, v: Optional[str]) -> Optional[str]:
        return _validate_iso_date(v)


class Notification(BaseModel):
    notification_id: str = Field(..., min_length=1)
    source_id: str = Field(..., min_length=1)
    organization: str = Field(..., min_length=1)
    notification_number: Optional[str] = None
    title: str = Field(..., min_length=1)
    official_notification_url: str = Field(..., pattern=r"^https?://")
    source_url: str = Field(..., pattern=r"^https?://")
    document_type: str = Field(default="pdf")
    document_hash: str = Field(..., min_length=1)
    notification_date: Optional[str] = None
    first_discovered_at: str
    last_verified_at: Optional[str] = None
    verification_status: VerificationStatus = (
        VerificationStatus.AWAITING_VERIFICATION
    )
    related_notification_id: Optional[str] = None
    update_type: Optional[str] = None
    extraction_status: Optional[str] = None

    @field_validator(
        "notification_date", "first_discovered_at", "last_verified_at"
    )
    @classmethod
    def check_dates(cls, v: Optional[str]) -> Optional[str]:
        return _validate_iso_date(v)


class VacancyUpdate(BaseModel):
    update_id: str = Field(..., min_length=1)
    notification_id: str = Field(..., min_length=1)
    source_id: str = Field(..., min_length=1)
    organization: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    update_type: str = Field(default="corrigendum")
    official_notification_url: str = Field(..., pattern=r"^https?://")
    related_notification_id: Optional[str] = None
    extended_end_date: Optional[str] = None
    detected_at: str

    @field_validator("extended_end_date", "detected_at")
    @classmethod
    def check_update_dates(cls, v: Optional[str]) -> Optional[str]:
        return _validate_iso_date(v)


class Vacancy(BaseModel):
    vacancy_id: str = Field(..., min_length=1)
    notification_id: str = Field(..., min_length=1)
    organization: str = Field(..., min_length=1)
    organization_category: str = Field(..., min_length=1)
    post_name: str = Field(..., min_length=1)
    department: str = ""
    job_description: str = ""
    employment_type: EmploymentType = EmploymentType.UNCLASSIFIED
    employer: str = ""
    recruiting_agency: str = ""
    staffing_agency: str = ""
    job_location: str = ""
    state: str = ""
    district: str = ""
    qualification: List[str] = Field(default_factory=list)
    eligible_degrees: List[str] = Field(default_factory=list)
    eligible_branches: List[str] = Field(default_factory=list)
    experience_required: str = ""
    age_limit: str = ""
    application_fee: str = ""
    selection_process: str = ""
    vacancy_breakdown: str = ""
    salary_min: Optional[int] = Field(default=None, ge=0)
    salary_max: Optional[int] = Field(default=None, ge=0)
    salary_description: str = ""
    vacancies_count: Optional[int] = Field(default=None, ge=1)
    application_start_date: Optional[str] = None
    application_end_date: Optional[str] = None
    notification_date: Optional[str] = None
    application_url: str = ""
    official_notification_url: str = Field(..., pattern=r"^https?://")
    source_url: str = Field(..., pattern=r"^https?://")
    document_hash: str = Field(..., min_length=1)
    it_relevance: ITRelevance = ITRelevance.LOW
    verification_status: VerificationStatus = (
        VerificationStatus.AWAITING_VERIFICATION
    )
    application_status: ApplicationStatus = ApplicationStatus.UNKNOWN
    first_discovered_at: str
    last_updated_at: str

    @field_validator(
        "application_start_date",
        "application_end_date",
        "notification_date",
        "first_discovered_at",
        "last_updated_at",
    )
    @classmethod
    def check_dates(cls, v: Optional[str]) -> Optional[str]:
        return _validate_iso_date(v)


class VacancyUpdate(BaseModel):
    update_id: str = Field(..., min_length=1)
    notification_id: str = Field(..., min_length=1)
    source_id: str = Field(..., min_length=1)
    organization: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    update_type: str = Field(default="corrigendum")
    official_notification_url: str = Field(..., pattern=r"^https?://")
    related_notification_id: Optional[str] = None
    extended_end_date: Optional[str] = None
    detected_at: str

    @field_validator("extended_end_date", "detected_at")
    @classmethod
    def check_update_dates(cls, v: Optional[str]) -> Optional[str]:
        return _validate_iso_date(v)
