"""Configurable rule-based employment category classifier."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Dict, List

from backend.database.schemas import EmploymentType

_PRIORITY_ORDER = (
    EmploymentType.OUTSOURCED,
    EmploymentType.APPRENTICESHIP,
    EmploymentType.PROJECT_BASED,
    EmploymentType.CONTRACTUAL,
    EmploymentType.TEMPORARY,
    EmploymentType.PSU_REGULAR,
    EmploymentType.PERMANENT,
)


@dataclass
class EmploymentClassificationResult:
    employment_type: EmploymentType
    staffing_agency: str = ""
    contract_duration: str = ""


def _matches_any(text: str, keywords: List[str]) -> bool:
    lower = text.lower()
    return any(re.search(rf"\b{re.escape(kw.lower())}\b", lower) for kw in keywords)


def classify_employment(
    text: str,
    organization_category: str,
    classifications_cfg: Dict,
) -> EmploymentClassificationResult:
    """Classify employment type from explicit notification text without guessing."""
    rules: Dict[str, List[str]] = classifications_cfg.get("employment_rules", {})

    matched_type = EmploymentType.UNCLASSIFIED
    for emp_type in _PRIORITY_ORDER:
        keywords = rules.get(emp_type.value, [])
        if keywords and _matches_any(text, keywords):
            if (
                emp_type == EmploymentType.PERMANENT
                and organization_category.upper() == "PSU"
            ):
                matched_type = EmploymentType.PSU_REGULAR
            else:
                matched_type = emp_type
            break

    staffing_agency = ""
    if matched_type == EmploymentType.OUTSOURCED:
        agency_match = re.search(
            r"(?:deployed\s+through|outsourced\s+(?:to|via|through)|staffing\s+agency)\s*[:\-]?\s*([A-Za-z0-9 &.,()-]{3,60})",
            text,
            flags=re.IGNORECASE,
        )
        if agency_match:
            staffing_agency = agency_match.group(1).strip(" .")

    duration = ""
    dur_match = re.search(
        r"(?:contract\s+duration|period\s+of\s+engagement|duration)\s*[:\-]?\s*([0-9]+\s*(?:years?|months?))",
        text,
        flags=re.IGNORECASE,
    )
    if dur_match:
        duration = dur_match.group(1).strip()

    return EmploymentClassificationResult(
        employment_type=matched_type,
        staffing_agency=staffing_agency,
        contract_duration=duration,
    )
