import {
  boolean,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const roleEnum = pgEnum('role', ['user', 'agent', 'admin']);
export const serviceTypeEnum = pgEnum('service_type', ['it', 'uiux', 'dkv']);
export const priorityEnum = pgEnum('ticket_priority', ['low', 'medium', 'high', 'critical']);
export const statusEnum = pgEnum('ticket_status', [
  'open',
  'queued',
  'in_progress',
  'waiting_info',
  'in_review',
  'resolved',
  'closed',
]);
export const sourceEnum = pgEnum('ticket_source', ['web', 'whatsapp']);
export const senderTypeEnum = pgEnum('sender_type', ['user', 'agent', 'system']);

export const departments = pgTable('departments', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 120 }).notNull().unique(),
  description: text('description'),
  defaultPriority: priorityEnum('default_priority').notNull().default('medium'),
  priorityRank: smallint('priority_rank').notNull().default(3),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 30 }),
  role: roleEnum('role').notNull().default('user'),
  departmentId: integer('department_id').references(() => departments.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const briefTemplates = pgTable('brief_templates', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 80 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  serviceType: serviceTypeEnum('service_type').notNull().default('dkv'),
  version: integer('version').notNull().default(1),
  isActive: boolean('is_active').notNull().default(true),
  schemaJson: jsonb('schema_json').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 160 }).notNull(),
  description: text('description'),
  serviceType: serviceTypeEnum('service_type').notNull().default('it'),
  estimatedTurnaroundHours: integer('estimated_turnaround_hours').notNull().default(24),
  defaultBriefTemplateId: integer('default_brief_template_id').references(() => briefTemplates.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const trainingCourses = pgTable('training_courses', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull().unique(),
  certificationBody: varchar('certification_body', { length: 20 }).notNull().default('KEMNAKER'),
  categoryGroup: varchar('category_group', { length: 120 }),
  jp: smallint('jp').notNull(),
  days: smallint('days').notNull(),
  defaultMethod: varchar('default_method', { length: 20 }).notNull().default('Blended'),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: smallint('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const tickets = pgTable('tickets', {
  id: serial('id').primaryKey(),
  ticketNumber: varchar('ticket_number', { length: 30 }).notNull().unique(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  categoryId: integer('category_id').references(() => categories.id, { onDelete: 'set null' }),
  serviceType: serviceTypeEnum('service_type').notNull(),
  priority: priorityEnum('priority').notNull().default('medium'),
  status: statusEnum('status').notNull().default('open'),
  queueNumber: integer('queue_number'),
  priorityOverrideReason: text('priority_override_reason'),
  requestedDueDate: date('requested_due_date'),
  estimatedStartAt: timestamp('estimated_start_at'),
  estimatedCompletionAt: timestamp('estimated_completion_at'),
  startedAt: timestamp('started_at'),
  briefTemplateId: integer('brief_template_id').references(() => briefTemplates.id, {
    onDelete: 'set null',
  }),
  briefVersion: smallint('brief_version'),
  batchId: uuid('batch_id'),
  scheduleMonth: varchar('schedule_month', { length: 7 }),
  source: sourceEnum('source').notNull().default('web'),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  assignedAgentId: integer('assigned_agent_id').references(() => users.id, { onDelete: 'set null' }),
  departmentId: integer('department_id').references(() => departments.id, { onDelete: 'set null' }),
  deliverableUrl: text('deliverable_url'),
  resolvedAt: timestamp('resolved_at'),
  closedAt: timestamp('closed_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const ticketBriefs = pgTable('ticket_briefs', {
  id: serial('id').primaryKey(),
  ticketId: integer('ticket_id')
    .notNull()
    .unique()
    .references(() => tickets.id, { onDelete: 'cascade' }),
  briefTemplateId: integer('brief_template_id')
    .notNull()
    .references(() => briefTemplates.id, { onDelete: 'cascade' }),
  templateVersion: integer('template_version').notNull().default(1),
  variant: varchar('variant', { length: 50 }),
  answersJson: jsonb('answers_json').notNull(),
  summaryText: text('summary_text'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const ticketAttachments = pgTable('ticket_attachments', {
  id: serial('id').primaryKey(),
  ticketId: integer('ticket_id')
    .notNull()
    .references(() => tickets.id, { onDelete: 'cascade' }),
  uploadedBy: integer('uploaded_by')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  fieldKey: varchar('field_key', { length: 40 }).notNull().default('general'),
  originalName: varchar('original_name', { length: 255 }).notNull(),
  blobUrl: text('blob_url').notNull(),
  mimeType: varchar('mime_type', { length: 120 }).notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const ticketMessages = pgTable('ticket_messages', {
  id: serial('id').primaryKey(),
  ticketId: integer('ticket_id')
    .notNull()
    .references(() => tickets.id, { onDelete: 'cascade' }),
  senderId: integer('sender_id').references(() => users.id, { onDelete: 'set null' }),
  senderType: senderTypeEnum('sender_type').notNull().default('user'),
  body: text('body').notNull(),
  isInternal: boolean('is_internal').notNull().default(false),
  source: sourceEnum('source').notNull().default('web'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const ticketLogs = pgTable('ticket_logs', {
  id: serial('id').primaryKey(),
  ticketId: integer('ticket_id')
    .notNull()
    .references(() => tickets.id, { onDelete: 'cascade' }),
  actorId: integer('actor_id').references(() => users.id, { onDelete: 'set null' }),
  action: varchar('action', { length: 50 }).notNull(),
  fromValue: varchar('from_value', { length: 255 }),
  toValue: varchar('to_value', { length: 255 }),
  note: text('note'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const slaRules = pgTable('sla_rules', {
  id: serial('id').primaryKey(),
  priority: priorityEnum('priority').notNull().unique(),
  responseTimeMinutes: integer('response_time_minutes').notNull(),
  resolutionTimeMinutes: integer('resolution_time_minutes').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  ticketId: integer('ticket_id').references(() => tickets.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 160 }).notNull(),
  body: text('body').notNull(),
  type: varchar('type', { length: 40 }).notNull().default('ticket'),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

