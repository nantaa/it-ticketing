export type Role = 'user' | 'agent' | 'admin';
export type ServiceType = 'it' | 'uiux' | 'dkv';
export type TicketStatus =
  | 'open'
  | 'queued'
  | 'in_progress'
  | 'waiting_info'
  | 'in_review'
  | 'resolved'
  | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type TicketSource = 'web' | 'whatsapp';
export type SenderType = 'user' | 'agent' | 'system';
export type MessageSource = 'web' | 'whatsapp';

export interface Department {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  department_id?: number;
  department_name?: string | null;
  department_default_priority?: TicketPriority;
  department?: Department;
  email_verified_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: number;
  name: string;
  description: string;
  service_type: ServiceType;
  estimated_turnaround_hours: number;
  default_brief_template_id?: number;
  default_priority: TicketPriority;
  created_at: string;
  updated_at: string;
}

export interface TrainingCourse {
  id: number;
  name: string;
  certification_body: 'KEMNAKER' | 'BNSP' | string;
  category_group?: string;
  jp: number;
  days: number;
  default_method: 'Classical' | 'Online' | 'Blended' | string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface BriefTemplate {
  id: number;
  slug: string;
  name: string;
  service_type: ServiceType;
  version: number;
  is_active: boolean;
  schema_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface TicketBrief {
  id: number;
  ticket_id: number;
  brief_template_id: number;
  template_version: number;
  variant?: string;
  answers_json: Record<string, unknown>;
  summary_text?: string;
  template?: BriefTemplate;
  created_at: string;
  updated_at: string;
}

export interface QueueItem {
  id: number;
  ticket_number: string;
  service_type: ServiceType;
  category?: string;
  priority: TicketPriority;
  status: TicketStatus;
  queue_number: number;
  tickets_ahead: number;
  requested_due_date?: string;
  estimated_start_at?: string;
  estimated_completion_at?: string;
  created_at: string;
}

export interface Ticket {
  id: number;
  ticket_number: string;
  title: string;
  description: string;
  category_id: number;
  category?: Category;
  service_type: ServiceType;
  priority: TicketPriority;
  status: TicketStatus;
  queue_number?: number;
  priority_override_reason?: string;
  requested_due_date?: string;
  estimated_start_at?: string;
  estimated_completion_at?: string;
  started_at?: string;
  brief_template_id?: number;
  brief_version?: number;
  brief?: TicketBrief;
  source: TicketSource;
  user_id: number;
  user?: User;
  assigned_agent_id?: number;
  assigned_agent?: User;
  department_id?: number;
  department?: Department;
  wa_phone?: string;
  resolved_at?: string;
  closed_at?: string;
  created_at: string;
  updated_at: string;
  messages_count?: number;
  sla_deadline?: string;
}

export interface TicketMessage {
  id: number;
  ticket_id: number;
  sender_id?: number;
  sender?: User;
  sender_type: SenderType;
  body: string;
  is_internal: boolean;
  source: MessageSource;
  wa_message_id?: string;
  created_at: string;
  updated_at: string;
}

export interface TicketLog {
  id: number;
  ticket_id: number;
  actor_id?: number;
  actor?: User;
  action: string;
  from_value?: string;
  to_value?: string;
  note?: string;
  created_at: string;
}

export interface SlaRule {
  id: number;
  priority: TicketPriority;
  response_time_minutes: number;
  resolution_time_minutes: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SlaBreache {
  id: number;
  ticket_id: number;
  rule_id: number;
  breach_type: 'response' | 'resolution';
  breached_at: string;
  notified_at?: string;
}

export interface Notification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  read_at?: string;
  created_at: string;
}

export interface WaContact {
  id: number;
  phone: string;
  display_name: string;
  user_id?: number;
  user?: User;
  last_interaction_at: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
}

export interface DashboardStats {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_today: number;
  avg_resolution_hours: number;
  sla_breaches: number;
  tickets_by_priority: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  tickets_by_status: {
    open: number;
    in_progress: number;
    resolved: number;
    closed: number;
  };
  recent_tickets: Ticket[];
}
