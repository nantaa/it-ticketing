# Delta IT Helpdesk Ticketing System

A production-grade IT support ticketing system for Delta Group.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16 (App Router) + Tailwind CSS |
| Backend | Laravel 11 REST API |
| Database | MariaDB |
| Auth | Laravel Sanctum |
| Queue | Laravel Queue (database/Redis) |
| Realtime | Pusher/Soketi + polling fallback |
| WhatsApp | Meta WhatsApp Cloud API |

---

## Quick Start

### Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
```

### Backend (Laravel)

```bash
cd backend
cp .env.example .env
# Edit .env — set DB_DATABASE, DB_USERNAME, DB_PASSWORD for MariaDB

php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan serve
# → http://localhost:8000
```

**Demo Accounts (after seeding):**
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@delta.co.id | password |
| Agent | budi@delta.co.id | password |
| User | user@delta.co.id | password |

---

## Project Structure

```
it-ticketing-delta/
├── frontend/                    ← Next.js 16 App
│   └── src/
│       ├── app/                 ← Pages (App Router)
│       │   ├── dashboard/       ← Agent/Admin pages
│       │   ├── admin/           ← Admin-only pages
│       │   ├── portal/          ← End-user portal
│       │   └── login/
│       ├── components/
│       │   ├── layout/          ← Sidebar, Topbar, DashboardLayout
│       │   ├── tickets/         ← TicketTable, ConversationThread, ReplyBox
│       │   └── ui/              ← Badges, SlaCountdown, NotificationBell
│       └── lib/
│           ├── types.ts         ← TypeScript interfaces
│           ├── store.ts         ← Zustand stores (auth, notifications, ui)
│           ├── utils.ts         ← Helpers, formatters
│           └── mock-data.ts     ← Demo data for frontend
│
└── backend/                     ← Laravel 11 API
    ├── app/
    │   ├── Models/              ← Ticket, User, TicketMessage, etc.
    │   ├── Http/Controllers/Api/← AuthController, TicketController, etc.
    │   ├── Services/            ← TicketService, WhatsAppService, SlaService
    │   ├── Jobs/                ← SendWhatsAppMessageJob, CheckSlaBreachJob
    │   ├── Events/              ← TicketCreated, SlaBreached, etc.
    │   ├── Policies/            ← TicketPolicy
    │   └── Http/Middleware/     ← EnsureRole, VerifyWhatsAppWebhook
    ├── database/
    │   ├── migrations/          ← Complete schema (11 tables)
    │   └── seeders/             ← Demo data seeder
    ├── routes/
    │   ├── api.php              ← All API routes
    │   └── console.php          ← Scheduler (SLA checks every 5min)
    └── config/
        └── whatsapp.php         ← WhatsApp API config
```

---

## Key Features

- ✅ **Ticket Management** — Create, assign, update status, filter by priority/status
- ✅ **Role System** — User / Agent / Admin with policy-based access control
- ✅ **Conversation Thread** — Public replies + internal notes (agent-only)
- ✅ **SLA Tracking** — Per-priority SLA rules with breach detection
- ✅ **WhatsApp Integration** — Incoming webhook → auto-ticket, agent reply → WA send
- ✅ **Real-time Notifications** — Broadcasting via Pusher/Soketi + polling fallback
- ✅ **Admin Panel** — User management, category management, reports
- ✅ **Security** — HMAC webhook verification, Sanctum auth, role middleware, rate limiting

---

## WhatsApp Setup

1. Create a Meta app at https://developers.facebook.com
2. Add WhatsApp product, get Phone Number ID and Access Token
3. Set webhook URL: `https://yourdomain.com/api/webhook/whatsapp`
4. Verify token: `delta_helpdesk_verify_token` (change in `.env`)
5. Fill in `.env`:
   ```
   WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
   WHATSAPP_ACCESS_TOKEN=your_access_token
   WHATSAPP_APP_SECRET=your_app_secret
   ```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/login` | Login |
| GET | `/api/me` | Current user |
| GET | `/api/tickets` | List tickets (filtered) |
| POST | `/api/tickets` | Create ticket |
| GET | `/api/tickets/{id}` | Ticket detail |
| PUT | `/api/tickets/{id}` | Update ticket |
| POST | `/api/tickets/{id}/assign` | Assign agent |
| POST | `/api/tickets/{id}/status` | Change status |
| GET | `/api/tickets/{id}/messages` | Get messages |
| POST | `/api/tickets/{id}/messages` | Send reply |
| GET | `/api/notifications` | Notifications |
| POST | `/api/notifications/read-all` | Mark all read |
| GET | `/api/health` | Health check |
| GET | `/api/webhook/whatsapp` | WA verification |
| POST | `/api/webhook/whatsapp` | WA incoming |

---

## Running the Queue Worker

```bash
# All queues
php artisan queue:work

# Specific queues
php artisan queue:work --queue=whatsapp,notifications,sla,default
```

## Running the Scheduler

```bash
php artisan schedule:work
```

---

*Delta Group IT Department — Internal System*
