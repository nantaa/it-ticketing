# Claude Build Prompt: Delta IT Helpdesk Ticketing System

> **How to use this prompt:** This file is a structured master prompt. Copy each section's prompt block into Claude (Projects or a fresh conversation) in the order listed. Each section is self-contained and references prior outputs where needed. Use Claude Projects to maintain context across sections, or paste relevant prior outputs manually.

---

## 🗂️ Project Context (Include This in Every Session)

```
You are a senior full-stack engineer helping build "Delta IT Helpdesk" — a production-grade IT support ticketing system.

Tech stack:
- Frontend: Next.js (App Router), Tailwind CSS
- Backend: Laravel 11 (REST API), Laravel Queue, Laravel Echo
- Database: MariaDB
- Integration: WhatsApp Cloud API (Meta)
- Realtime: WebSocket via Pusher/Soketi, fallback polling
- Auth: Laravel Sanctum (SPA + API token)

Design philosophy:
- Modular, scalable, production-style code
- Minimal but structured UI (dashboard-centric, grid-based)
- Security-first (webhook verification, auth guards, input validation)
- Queue-based async processing for all external API calls

Roles: User | Agent | Admin
Ticket status flow: Open → In Progress → Resolved → Closed
Priority levels: Low | Medium | High | Critical
```

---

## Section 1 — System Architecture Diagram

```
Using the Delta IT Helpdesk project context above, produce a full system architecture document.

Include:

1. High-level component diagram (describe as ASCII or structured text with clear boundaries):
   - Next.js frontend (browser)
   - Laravel API server
   - MariaDB database
   - Redis (queue broker)
   - Queue workers
   - WhatsApp Cloud API (Meta webhook + send endpoint)
   - WebSocket server (Pusher/Soketi)
   - Browser Notification API

2. Request lifecycle flows — describe step-by-step for each:
   a. User submits ticket via web form
   b. Incoming WhatsApp message → ticket creation
   c. Agent replies from dashboard → message sent to WhatsApp user
   d. SLA breach detection and notification

3. Infrastructure topology:
   - Which services run on the same server vs. separate
   - Recommended local dev setup (Docker Compose services list)
   - Recommended minimal production setup

4. Key design decisions to justify:
   - Why Laravel Queue for WhatsApp sends
   - Why WebSocket + polling fallback
   - Why Sanctum for auth (not Passport)

Format as a structured technical document with clear section headers and numbered points. No code yet — architecture and rationale only.
```

---

## Section 2 — Database Schema

```
Using the Delta IT Helpdesk project context, design the complete MariaDB database schema.

For each table provide:
- Table name and purpose
- All columns: name, type, nullable, default, constraints
- Primary key and foreign keys
- Indexes (including composite indexes)
- Brief note on any important design decisions

Tables to design:

1. users
   - id, name, email, password, phone (for WA mapping), role (enum: user/agent/admin), department_id (nullable FK), email_verified_at, remember_token, timestamps, soft deletes

2. departments
   - id, name, description, timestamps

3. tickets
   - id, ticket_number (unique, formatted: TKT-YYYYMMDD-XXXX), title, description, category_id (FK), priority (enum), status (enum), source (enum: web/whatsapp), user_id (FK, submitter), assigned_agent_id (nullable FK), department_id (nullable FK), wa_phone (nullable, for WA-sourced tickets), resolved_at, closed_at, timestamps, soft deletes

4. categories
   - id, name, description, default_priority, timestamps

5. ticket_messages
   - id, ticket_id (FK), sender_id (FK to users, nullable for WA anonymous), sender_type (enum: user/agent/system), body, is_internal (bool, agent-only notes), source (enum: web/whatsapp), wa_message_id (nullable, for dedup), timestamps

6. ticket_logs
   - id, ticket_id (FK), actor_id (nullable FK to users), action (e.g. "status_changed", "assigned", "priority_changed"), from_value, to_value, note, timestamps

7. sla_rules
   - id, priority (enum), response_time_minutes, resolution_time_minutes, is_active, timestamps

8. sla_breaches
   - id, ticket_id (FK), rule_id (FK), breach_type (enum: response/resolution), breached_at, notified_at, timestamps

9. notifications
   - id, user_id (FK), type, title, body, data (JSON), read_at (nullable), timestamps

10. wa_contacts
    - id, phone, display_name, user_id (nullable FK), last_interaction_at, timestamps

11. assets (optional)
    - id, name, serial_number, assigned_user_id, department_id, type, status, timestamps

Output:
- Full schema as SQL CREATE TABLE statements (MariaDB syntax)
- Separate section: Entity Relationship summary (which tables relate to which and how: one-to-many, many-to-many, etc.)
- Separate section: Indexing strategy explanation
```

---

## Section 3 — Laravel Backend Structure

```
Using the Delta IT Helpdesk project context and the database schema from Section 2, design the complete Laravel 11 backend project structure.

Output the following:

### 3.1 Directory Tree
Full annotated directory tree for app/, routes/, config/, database/, and jobs/. Show file names and one-line purpose comments.

### 3.2 Controllers (Resource-style, API only)
For each controller, list:
- Class name and route prefix
- All methods with HTTP verb, URI, middleware, and brief description
- Any policy/gate applied

Controllers needed:
- AuthController (login, logout, me, refresh)
- TicketController (index, store, show, update, destroy, assign, changeStatus)
- TicketMessageController (index, store — supports internal notes flag)
- NotificationController (index, markRead, markAllRead)
- WebhookWhatsAppController (receive — POST /webhook/whatsapp)
- AdminUserController (index, store, show, update, destroy)
- AdminSlaController (index, store, update)
- AdminReportController (summary stats endpoint)
- CategoryController (CRUD)
- DepartmentController (CRUD)

### 3.3 Services Layer
For each service class, list:
- Class name
- Constructor dependencies (injected)
- All public methods with parameters, return type, and description

Services needed:
- TicketService (createTicket, updateStatus, assignAgent, closeTicket)
- WhatsAppService (sendMessage, parseIncoming, mapContact)
- SlaService (evaluateSla, checkBreach, dispatchBreachAlert)
- NotificationService (notifyAssignment, notifyNewWaTicket, notifyStatusChange, notifySla)
- TicketNumberService (generate unique formatted ticket number)

### 3.4 Jobs (Queue)
For each job:
- Class name
- Queue name (default/whatsapp/notifications)
- Handle() logic summary
- Retry strategy and failure handling

Jobs needed:
- SendWhatsAppMessageJob
- ProcessIncomingWhatsAppJob
- CheckSlaBreachJob (scheduled)
- SendNotificationJob

### 3.5 Events & Listeners
List all Laravel events and their listeners:
- TicketCreated → NotifyAgentsListener, SendWaConfirmationListener
- TicketAssigned → NotifyAgentListener
- TicketStatusChanged → NotifyUserListener, LogTicketChangeListener
- SlaBreached → NotifySlaAlertListener
- NewWhatsAppTicket → NotifyAgentsListener

### 3.6 Middleware
- EnsureRole (role-based access: user/agent/admin)
- VerifyWhatsAppWebhook (HMAC signature check)
- ThrottleWhatsAppWebhook

### 3.7 Request Validation Classes
List all FormRequest classes with their rules array (full rules, not summary).

### 3.8 Policies
- TicketPolicy (view, update, delete, assign — per role)
- UserPolicy (admin-only mutations)

### 3.9 Seeders & Factories
- DatabaseSeeder sequence
- Factories: UserFactory, TicketFactory, TicketMessageFactory, SlaRuleSeeder (default values)

For each section, provide the actual PHP code for the most critical/complex class (e.g., WhatsAppService, TicketService, ProcessIncomingWhatsAppJob, VerifyWhatsAppWebhook middleware). For the rest, provide the annotated structure.
```

---

## Section 4 — Next.js Frontend Structure

```
Using the Delta IT Helpdesk project context, design the complete Next.js 14 (App Router) frontend structure.

### 4.1 Directory Tree
Full annotated directory tree for app/, components/, lib/, hooks/, types/, and store/ (Zustand or Context). Show file names and one-line purpose comments.

### 4.2 Route Map (App Router)
List all routes with:
- File path (e.g., app/dashboard/tickets/[id]/page.tsx)
- Page title and purpose
- Required role to access
- Key data fetched (SWR/fetch calls)

Routes to include:
- / (redirect to /dashboard or /login)
- /login
- /dashboard (agent/admin overview)
- /dashboard/tickets (list with filters: status, priority, assignee)
- /dashboard/tickets/new (create form)
- /dashboard/tickets/[id] (detail + conversation thread)
- /dashboard/tickets/[id]/edit
- /profile
- /admin/users
- /admin/sla
- /admin/categories
- /admin/reports

User portal (separate layout):
- /portal (user's own tickets)
- /portal/tickets/new
- /portal/tickets/[id]

### 4.3 Component Library
For each component, list:
- Component name and file path
- Props interface (TypeScript)
- Brief description

Components needed:
- Layout: DashboardLayout, PortalLayout, Sidebar, Topbar, NotificationBell
- Tickets: TicketCard, TicketTable, TicketFilters, TicketStatusBadge, PriorityBadge, SlaCountdown
- Conversation: ConversationThread, MessageBubble, ReplyBox, InternalNoteToggle
- Forms: TicketForm, AssignAgentSelect, StatusSelect
- Notifications: NotificationPanel, NotificationItem
- UI primitives: Modal, Drawer, ConfirmDialog, Toast, Skeleton, EmptyState, LoadingSpinner

### 4.4 API Client Layer
- Base fetch wrapper with auth header injection and error handling
- All API call functions organized by resource (tickets, auth, notifications, admin)
- SWR hooks for data fetching with revalidation strategy

### 4.5 Real-time Integration
- Laravel Echo setup (Pusher/Soketi config)
- useTicketChannel() hook — listen for ticket updates
- useNotifications() hook — listen for notification events
- Polling fallback implementation (configurable interval, auto-disable when WS connected)

### 4.6 Auth Flow
- Sanctum CSRF cookie handling
- Auth context/store (user, role, token)
- Protected route wrapper
- Role-based component rendering (useRole() hook)

### 4.7 State Management
- What lives in global state (Zustand/Context) vs. local state vs. SWR cache
- Store slices: authStore, notificationStore, uiStore (sidebar open, active filters)

For each section provide the TypeScript interfaces and the implementation code for the 3 most complex components/hooks (e.g., ConversationThread, SlaCountdown, useTicketChannel).
```

---

## Section 5 — WhatsApp API Integration

```
Using the Delta IT Helpdesk project context, provide a complete WhatsApp Cloud API integration guide and implementation.

### 5.1 Meta App Setup Checklist
Step-by-step: create Meta app, configure WhatsApp product, get Phone Number ID, Access Token, webhook setup (verify token, callback URL), required permissions.

### 5.2 Webhook Verification Endpoint
Full Laravel code for:
- GET /webhook/whatsapp (Meta hub.verify challenge)
- POST /webhook/whatsapp (incoming message handler)
- HMAC-SHA256 signature verification middleware
- Webhook payload structure (annotated JSON example for text message, document, image)

### 5.3 Incoming Message Processing (Full Flow)
Full PHP implementation for ProcessIncomingWhatsAppJob:
- Parse payload (handle text, image, document types)
- Look up or create wa_contacts record
- Map phone → user account if exists
- Duplicate detection (wa_message_id dedup check)
- Create ticket or append message to existing open ticket from same phone
- Dispatch SendWhatsAppMessageJob for auto-reply confirmation
- Error handling and logging

### 5.4 Sending Messages
Full PHP implementation for WhatsAppService::sendMessage():
- HTTP client (Laravel Http facade) call to Meta Graph API
- Message template support (for structured confirmations)
- Plain text message support
- Error handling (rate limits, invalid phone, API errors)
- Retry logic via job retry

### 5.5 Auto-Reply Templates
- Ticket created confirmation message template
- Ticket status update notification message
- How to register templates in Meta Business Manager

### 5.6 Security Hardening
- Webhook signature verification (code)
- Rate limiting incoming webhook (throttle middleware config)
- Spam prevention: max open tickets per phone per day
- Sanitizing incoming message content before DB insert

### 5.7 Testing WhatsApp Integration Locally
- ngrok setup for webhook testing
- Meta test phone numbers
- Simulating webhook payload with curl commands (provide exact curl examples)
- Logging strategy for debugging
```

---

## Section 6 — Real-Time Notification Architecture

```
Using the Delta IT Helpdesk project context, design and implement the complete real-time notification system.

### 6.1 Architecture Decision
Compare and recommend between:
- Pusher (hosted) — pros/cons
- Soketi (self-hosted Pusher-compatible) — pros/cons
- Laravel Reverb (native) — pros/cons
Provide a clear recommendation for this project with reasoning.

### 6.2 Laravel Broadcasting Setup
- Full config for chosen solution (broadcasting.php, .env vars)
- Channel definitions (routes/channels.php):
  - private-user.{userId} — personal notifications
  - private-ticket.{ticketId} — ticket conversation updates
  - private-agents — all-agent broadcast channel (new ticket alerts)
- BroadcastServiceProvider registration

### 6.3 Broadcast Events (Full Code)
Implement all broadcast event classes:
- TicketCreatedEvent (broadcasts to private-agents)
- TicketAssignedEvent (broadcasts to assigned agent's private channel)
- TicketMessageAddedEvent (broadcasts to private-ticket.{ticketId})
- TicketStatusChangedEvent (broadcasts to ticket submitter + assigned agent)
- SlaBreachWarningEvent (broadcasts to private-agents)

Each event: full PHP class with broadcastOn(), broadcastWith(), broadcastAs().

### 6.4 Frontend Real-Time (Full Code)
- Laravel Echo initialization (laravel-echo + pusher-js)
- useNotifications() hook — subscribe to user's private channel, update notification store
- useTicketChannel(ticketId) hook — subscribe to ticket channel, append new messages in real-time
- Connection state management (connected/reconnecting/failed)

### 6.5 Polling Fallback (Full Code)
- PollingService class — configurable interval (default 15s)
- Auto-activates when Echo connection fails
- Auto-deactivates when Echo reconnects
- Endpoints polled: GET /notifications?unread=true, GET /tickets/{id}/messages?after={lastId}
- usePollingFallback() hook implementation

### 6.6 Browser Notification API
- Permission request flow (when and how to ask)
- Notification dispatch on receiving broadcast events
- useDesktopNotifications() hook implementation
- Fallback for browsers without support
```

---

## Section 7 — Queue & Job Design

```
Using the Delta IT Helpdesk project context, design the complete queue and job system.

### 7.1 Queue Configuration
- Queue connections (config/queue.php): Redis as primary, database as fallback
- Queue names and their purpose:
  - default (general jobs)
  - whatsapp (WA API calls — isolated for rate limit management)
  - notifications (broadcasting and push)
  - sla (scheduled SLA checks)
- Worker configuration (horizon or plain artisan queue:work)
- Recommended Supervisor config for production (provide supervisord.conf)

### 7.2 All Job Classes (Full Implementation)
Provide complete PHP code for:

a) SendWhatsAppMessageJob
   - Constructor: ticketId, phoneNumber, messageBody, messageType
   - Handle: call WhatsAppService::sendMessage(), log result
   - Failed: log failure, create ticket_log entry, optionally alert admin
   - Retries: 3 attempts, backoff: [30, 60, 120] seconds
   - Unique job: prevent duplicate sends for same ticket+message

b) ProcessIncomingWhatsAppJob
   - Constructor: webhookPayload (array)
   - Handle: parse → dedup → create/update ticket → dispatch reply
   - Failed: log raw payload to failed_wa_payloads table for manual review

c) CheckSlaBreachJob
   - Handle: query all open/in-progress tickets, evaluate against sla_rules, create sla_breaches record, broadcast SlaBreachWarningEvent
   - Design as scheduled job (every 5 minutes via Laravel Scheduler)

d) SendNotificationJob
   - Constructor: userId, type, title, body, data
   - Handle: create notifications record, broadcast to user's private channel

### 7.3 Failed Job Handling
- failed_jobs table setup
- Custom failure handler: notify admin on 3rd failure of SendWhatsAppMessageJob
- Retry strategy per queue
- Artisan commands for monitoring (queue:failed, queue:retry, queue:flush)

### 7.4 Laravel Scheduler
Full app/Console/Kernel.php schedule() method:
- CheckSlaBreachJob — every 5 minutes
- PruneOldNotificationsJob — daily
- GenerateDailyTicketReportJob — daily at 07:00

### 7.5 Monitoring
- Laravel Horizon setup (if using Redis) — dashboard, queue metrics, slow jobs
- Logging strategy: what to log at INFO vs WARNING vs ERROR level
- Health check endpoint: GET /api/health (queue workers alive, DB connected, WA API reachable)
```

---

## Section 8 — Development Roadmap

```
Using the Delta IT Helpdesk project context, create a detailed step-by-step development roadmap.

Structure it as sprints. Each sprint should contain:
- Sprint name and goal
- Duration estimate (in days, assuming 1 solo developer, full-time)
- Ordered task list with time estimates
- Definition of Done for the sprint
- Any blockers or prerequisites

### Sprint 0: Project Setup (Day 1–2)
- Laravel project init, Sanctum, MariaDB connection
- Next.js project init, Tailwind, folder structure
- Docker Compose (Laravel + MariaDB + Redis + Soketi)
- Git repo, branching strategy, .env.example for both projects
- Run migrations for all tables (from Section 2 schema)

### Sprint 1: Auth + User Management (Day 3–5)
- Laravel: AuthController, User model, roles, Sanctum SPA auth
- Next.js: Login page, auth context, protected routes, role-based rendering

### Sprint 2: Core Ticket CRUD (Day 6–10)
- Laravel: TicketController, TicketService, categories, request validation, policies
- Next.js: Ticket list, ticket detail, create form, status/priority badges, filters

### Sprint 3: Ticket Conversation (Day 11–13)
- Laravel: TicketMessageController, internal notes, ticket_logs
- Next.js: ConversationThread, MessageBubble, ReplyBox, InternalNoteToggle

### Sprint 4: Real-Time Notifications (Day 14–17)
- Laravel: broadcasting setup, all broadcast events, NotificationController
- Next.js: Echo setup, useNotifications hook, NotificationBell, NotificationPanel, polling fallback

### Sprint 5: WhatsApp Integration (Day 18–23)
- Meta app setup, webhook endpoint, signature verification
- ProcessIncomingWhatsAppJob, WhatsAppService, auto-reply
- Agent reply → WA send flow
- Testing with ngrok + Meta test numbers

### Sprint 6: SLA System (Day 24–26)
- SlaService, CheckSlaBreachJob, SlaBreachWarningEvent
- Admin SLA config UI, SlaCountdown component on ticket cards
- Visual warning states (yellow/red based on remaining time)

### Sprint 7: Admin Panel (Day 27–30)
- User management, department management, category management
- Basic analytics: tickets by status, by priority, by agent, average resolution time
- Reports page with date filters

### Sprint 8: Polish + Security Hardening (Day 31–35)
- Full security audit (see Section 9)
- UI polish: empty states, loading skeletons, error boundaries
- Mobile responsiveness check
- End-to-end testing of all critical flows
- README documentation

Output the roadmap as a detailed table or structured list. For each task, indicate: task name, estimated hours, sprint day, and dependencies.
```

---

## Section 9 — Security Considerations

```
Using the Delta IT Helpdesk project context, provide a comprehensive security implementation guide.

### 9.1 API Security
For each item, provide: threat, mitigation strategy, and Laravel implementation code or config.

- Authentication: Sanctum SPA tokens, token expiry, token rotation
- Authorization: Policy enforcement on every controller method (code example: TicketPolicy)
- Input validation: All FormRequest rules (reference Section 3.7), mass assignment protection ($fillable vs $guarded)
- SQL injection: Eloquent ORM usage, when to use raw queries safely (DB::select with bindings)
- Rate limiting: throttle middleware per route group, custom rate limiter for login attempts
- CORS: config/cors.php settings for Next.js frontend domain only
- API versioning: /api/v1/ prefix, deprecation strategy

### 9.2 WhatsApp Webhook Security
- HMAC-SHA256 signature verification (full middleware code)
- Verify token validation (GET challenge)
- Payload size limit (max request size config)
- IP allowlist option for Meta webhook IPs
- Replay attack prevention (timestamp check in signature validation)

### 9.3 Frontend Security
- CSRF: Sanctum CSRF cookie flow for SPA
- XSS: Next.js output escaping, dangerouslySetInnerHTML prohibition
- Sensitive data: never log tokens, no PII in localStorage, httpOnly cookies for auth
- Content Security Policy headers (Next.js next.config.js headers())

### 9.4 Infrastructure Security
- .env management: never commit secrets, use environment-specific vaults
- Database: least-privilege DB user for Laravel app
- Webhook endpoint: not guessable URL (add random suffix or signature-only verification)
- Queue security: Redis with auth (requirepass), not exposed to public
- HTTPS: enforce TLS, HSTS header

### 9.5 Security Checklist
A final checklist (checkbox format) of all security items to verify before production launch, organized by layer: Laravel, Next.js, Database, Infrastructure, WhatsApp.
```

---

## 🔁 Session Management Tips

- **Use Claude Projects** and paste the "Project Context" block at the top of each session.
- After completing each section, **save the output** before starting the next.
- When starting Section 3+, paste a brief summary of your DB schema from Section 2 into the context.
- For code-heavy sections (3, 4, 5), ask Claude to **generate one subsection at a time** if the output is too long.
- Use the follow-up prompt: *"Continue from [subsection] and provide full implementation code"* to get deeper code.

---

## 📎 Quick Reference — Key Entities

| Entity | Key Fields |
|--------|-----------|
| Ticket | ticket_number, title, priority, status, source, user_id, assigned_agent_id |
| TicketMessage | ticket_id, sender_id, body, is_internal, source, wa_message_id |
| SlaRule | priority, response_time_minutes, resolution_time_minutes |
| WaContact | phone, display_name, user_id (nullable) |
| Notification | user_id, type, title, body, data (JSON), read_at |

---

*Generated for: Delta IT Helpdesk Ticketing System | Stack: Next.js + Laravel + MariaDB + WhatsApp Cloud API*
