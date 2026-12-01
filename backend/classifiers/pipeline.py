"""Combined classification pipeline for Vacancy records."""

from __future__ import annotations

from typing import Dict, Tuple

from backend.classifiers.employment_classifier import classify_employment
from backend.classifiers.it_classifier import classify_it_relevance
from backend.database.schemas import Vacancy


def classify_vacancy(
    vacancy: Vacancy,
    full_text: str,
    keywords_cfg: Dict,
    classifications_cfg: Dict,
) -> Tuple[Vacancy, bool]:
    """Apply IT relevance and employment classification to a Vacancy."""
    relevance, is_relevant = classify_it_relevance(
        post_name=vacancy.post_name,
        department=vacancy.department,
        job_description=vacancy.job_description or full_text,
        qualification=vacancy.qualification,
        eligible_degrees=vacancy.eligible_degrees,
        eligible_branches=vacancy.eligible_branches,
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
    )
    emp_res = classify_employment(
        text=full_text,
        organization_category=vacancy.organization_category,
        classifications_cfg=classifications_cfg,
        title_text=vacancy.post_name,
    )

    updated = vacancy.model_copy(
        update={
            "it_relevance": relevance,
            "employment_type": emp_res.employment_type,
            "staffing_agency": emp_res.staffing_agency or vacancy.staffing_agency,
        }
    )
    return updated, is_relevant
