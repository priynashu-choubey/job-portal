"""Abstract storage interface for GovIT Jobs India."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import List

from backend.database.schemas import Notification, Organization, Source, Vacancy, VacancyUpdate


class StorageBackend(ABC):
    """Storage abstraction allowing JSON now and PostgreSQL/Supabase later."""

    @abstractmethod
    def load_organizations(self) -> List[Organization]:
        raise NotImplementedError

    @abstractmethod
    def save_organizations(self, items: List[Organization]) -> None:
        raise NotImplementedError

    @abstractmethod
    def load_sources(self) -> List[Source]:
        raise NotImplementedError

    @abstractmethod
    def save_sources(self, items: List[Source]) -> None:
        raise NotImplementedError

    @abstractmethod
    def load_notifications(self) -> List[Notification]:
        raise NotImplementedError

    @abstractmethod
    def save_notifications(self, items: List[Notification]) -> None:
        raise NotImplementedError

    @abstractmethod
    def load_vacancies(self) -> List[Vacancy]:
        raise NotImplementedError

    @abstractmethod
    def save_vacancies(self, items: List[Vacancy]) -> None:
        raise NotImplementedError

    def load_updates(self) -> List[VacancyUpdate]:
        return []

    def save_updates(self, items: List[VacancyUpdate]) -> None:
        return None
