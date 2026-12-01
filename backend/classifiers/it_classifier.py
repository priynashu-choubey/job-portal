"""Configurable rule-based CS/IT relevance classifier."""

from __future__ import annotations

import re
from typing import Dict, List, Tuple

from backend.database.schemas import ITRelevance


def _contains_any(text: str, terms: List[str]) -> bool:
    lower = text.lower()
    return any(re.search(rf"\b{re.escape(t.lower())}\b", lower) for t in terms)


_NON_IT_DOMAIN_RE = re.compile(
    r"\b(?:geology|mining|medical\s+officer|staff\s+nurse|nursing|ayurved|veterinary|"
    r"agriculture|horticulture|forensic|civil\s+engineer|mechanical\s+engineer)\b",
    flags=re.IGNORECASE,
)


def classify_it_relevance(
    post_name: str,
    department: str,
    job_description: str,
    qualification: List[str],
    eligible_degrees: List[str],
    eligible_branches: List[str],
    keywords_cfg: Dict,
    classifications_cfg: Dict,
) -> Tuple[ITRelevance, bool]:
    """Classify CS/IT relevance as (ITRelevance, is_relevant_cs_it)."""
    rules = classifications_cfg.get("relevance_rules", {})
    combined_text = " ".join(
        [post_name, department, job_description, " ".join(qualification)]
    )

    has_it_designation = _contains_any(
        post_name, keywords_cfg.get("high_relevance_designations", [])
    )
    has_it_dept = _contains_any(department, rules.get("department_keywords", []))
    has_it_branch = bool(eligible_branches) or _contains_any(
        combined_text, keywords_cfg.get("eligible_branches", [])
    )
    has_mca_bca = _contains_any(combined_text, ["MCA", "BCA"])
    has_diploma = _contains_any(combined_text, rules.get("diploma_keywords", []))
    has_it_resp = _contains_any(
        job_description or combined_text, rules.get("responsibility_keywords", [])
    )

    if _NON_IT_DOMAIN_RE.search(post_name) and not (has_it_designation or has_it_branch):
        return ITRelevance.LOW, False

    if has_it_designation or (has_it_dept and (has_it_branch or has_mca_bca or has_diploma)):
        return ITRelevance.HIGH, True

    if has_mca_bca or (bool(eligible_degrees) and has_it_branch) or has_diploma:
        return ITRelevance.HIGH, True

    if has_it_resp or has_it_dept:
        return ITRelevance.MEDIUM, True

    exclusions = keywords_cfg.get("exclude_general_phrases", [])
    if _contains_any(combined_text, exclusions):
        return ITRelevance.LOW, False

    return ITRelevance.LOW, False
