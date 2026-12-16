export type QuestionFieldType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'dependent_select'
  | 'number'
  | 'checkbox';

export type RegistrationStatus =
  | 'registered'
  | 'confirmed'
  | 'cancelled'
  | 'checked_in'
  | 'pending_review';

export interface EventAgeCategory {
  id: number;
  event_id: string;
  category_code: string;
  category_name: string;
  dob_start: string;
  dob_end: string;
}

export interface EventQuestion {
  id: number;
  event_id: string;
  question_key: string;
  label: string;
  field_type: QuestionFieldType;
  options: string[] | Record<string, string[]>;
  required: boolean;
  sort_order: number;
  is_active: boolean;
}

export interface PaintingTheme {
  theme: string;
  topics: string[];
}

export interface PortalEvent {
  id: string;
  name: string;
  tagline?: string;
  subtitle: string;
  description?: string;
  event_date: string;
  reporting_time: string;
  start_time: string;
  venue: string;
  id_prefix: string;
  registration_open: boolean;
  capacity?: number | null;
  performance_categories?: string[];
  painting_themes?: PaintingTheme[];
  created_at?: string;
  age_categories: EventAgeCategory[];
  questions: EventQuestion[];
  rules: string[];
  registration_count: number;
}

export interface ParticipantRecord {
  id: string;
  participant_name: string;
  normalized_name: string;
  dob: string;
  parent_name: string;
  mobile: string;
  address: string;
  created_at?: string;
}

export interface RegistrationRecord {
  id: string;
  registration_code: string;
  participant_id: string;
  event_id: string;
  category_code: string;
  answers: Record<string, unknown>;
  status: RegistrationStatus;
  pdf_path: string | null;
  created_at: string;
  // Joined participant fields for UI & export
  participant?: ParticipantRecord;
  category_name?: string;
}

export interface PortalBootstrapResponse {
  configured: boolean;
  tablesReady: boolean;
  missingTables: string[];
  events: PortalEvent[];
  setupError?: string;
  apiReachable?: boolean;
  missingEnvVars?: string[];
  diagnostics?: {
    hasUrl: boolean;
    hasAnonKey: boolean;
    hasServiceRoleKey: boolean;
  };
}

export interface RegistrationConfirmation {
  registration: RegistrationRecord;
  participant: ParticipantRecord;
  event: PortalEvent;
  ageCategory: EventAgeCategory | null;
}

export interface LatestRegistrationSummary {
  id: string;
  registrationCode: string;
  participantName: string;
  parentName: string;
  mobile: string;
  eventId: string;
  eventName: string;
  categoryName: string;
  eventDate: string;
  status: RegistrationStatus;
  createdAt: string;
}

export interface AdminStatistics {
  totalRegistrations: number;
  confirmedRegistrations: number;
  cancelledRegistrations: number;
  checkedInRegistrations: number;
  pendingReviewRegistrations?: number;
  registrationsToday: number;
  totalEvents: number;
  openEvents: number;
  closedEvents: number;
  day1Count: number;
  day2Count: number;
  dayWiseCounts: Array<{
    eventDate: string;
    label: string;
    count: number;
  }>;
  latestRegistrations: LatestRegistrationSummary[];
  byEvent: Array<{
    eventId: string;
    idPrefix: string;
    eventName: string;
    eventDate: string;
    isOpen: boolean;
    count: number;
    categories: Array<{
      categoryCode: string;
      categoryName: string;
      count: number;
    }>;
  }>;
}

export interface HistoricalDuplicateGroup {
  identityKey: string;
  participantName: string;
  parentName: string;
  mobile: string;
  entries: Array<{
    registrationId: string;
    registrationCode: string;
    eventId: string;
    eventName: string;
    createdAt: string;
  }>;
}

