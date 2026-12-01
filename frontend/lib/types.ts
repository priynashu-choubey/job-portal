export interface Vacancy {
  vacancy_id: string;
  notification_id: string;
  organization: string;
  organization_category: string;
  post_name: string;
  department: string;
  job_description: string;
  employment_type: string;
  employer: string;
  recruiting_agency: string;
  staffing_agency: string;
  job_location: string;
  state: string;
  district: string;
  qualification: string[];
  eligible_degrees: string[];
  eligible_branches: string[];
  experience_required: string;
  age_limit: string;
  application_fee?: string;
  selection_process?: string;
  vacancy_breakdown?: string;
  salary_min: number | null;
  salary_max: number | null;
  salary_description: string;
  vacancies_count: number | null;
  application_start_date: string | null;
  application_end_date: string | null;
  notification_date: string | null;
  application_url: string;
  official_notification_url: string;
  source_url: string;
  document_hash: string;
  it_relevance: "HIGH" | "MEDIUM" | "LOW";
  verification_status: string;
  application_status: string;
  first_discovered_at: string;
  last_updated_at: string;
}

export interface SourceRecord {
  source_id: string;
  organization_name: string;
  official_website: string;
  recruitment_page_url: string;
  organization_category: string;
  state: string;
  monitoring_priority: string;
  monitoring_frequency_hours: number;
  scraper_type: string;
  enabled: boolean;
  last_checked_at?: string | null;
  last_successful_check_at?: string | null;
  health_status?: string;
  error_message?: string | null;
}

export interface NotificationRecord {
  notification_id: string;
  source_id: string;
  organization: string;
  notification_number?: string | null;
  title: string;
  official_notification_url: string;
  source_url: string;
  document_type: string;
  document_hash: string;
  notification_date?: string | null;
  first_discovered_at: string;
  last_verified_at?: string | null;
  verification_status: string;
  update_type?: string | null;
  extraction_status?: string | null;
}

export interface VacancyUpdate {
  update_id: string;
  notification_id: string;
  source_id: string;
  organization: string;
  title: string;
  update_type: string;
  official_notification_url: string;
  related_notification_id?: string | null;
  extended_end_date?: string | null;
  detected_at: string;
}

export interface CrawlState {
  last_run_at: string;
  total_sources: number;
  active_sources: number;
  healthy_sources: number;
  degraded_sources: number;
  failed_sources: number;
  documents_discovered_today: number;
  vacancies_extracted_today: number;
  total_notifications: number;
  total_vacancies: number;
}
