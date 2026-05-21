# Delta IT Helpdesk Ticketing System

## 1. Project Overview

Delta IT Helpdesk Ticketing is a modern web-based helpdesk system designed to manage IT support requests efficiently with real-time communication and external messaging integration.

The system will support:

* Web-based ticket management (Next.js frontend)
* Robust backend API (Laravel)
* WhatsApp-based ticket interaction (WA API)
* Real-time notification system

---

## 2. Core Objectives

* Provide centralized IT support ticketing
* Enable multi-channel ticket creation (web + WhatsApp)
* Deliver real-time notifications for agents
* Ensure scalable and modular architecture
* Build a portfolio-ready, production-style system

---

## 3. Tech Stack

### Frontend

* Next.js (React-based)
* Tailwind CSS (recommended for rapid UI)

### Backend

* Laravel (REST API + business logic)
* Laravel Queue (for async jobs)
* Laravel Events & Broadcasting (optional real-time)

### Database

* MariaDB (primary relational database)

### Integration

* WhatsApp API (send/receive messages as tickets)

### Realtime / Notifications

* WebSocket (Laravel Echo / Pusher optional)
* Fallback: polling

---

## 4. Core Features

### 4.1 Ticket Management

* Create ticket (web form or WhatsApp message)
* Fields:

  * Title
  * Description
  * Category
  * Priority (Low / Medium / High / Critical)
* Status flow:

  * Open → In Progress → Resolved → Closed

---

### 4.2 WhatsApp Integration (Key Feature 🚀)

* Incoming WhatsApp message → auto-create ticket
* Auto-reply confirmation:

  * “Your ticket has been created”
* Agents can reply from dashboard → sent to WhatsApp user

#### Additional logic:

* Map phone number → user identity
* Prevent duplicate ticket spam
* Tag messages by category (optional NLP in future)

---

### 4.3 User Roles

* User (submit/view own tickets)
* Agent (handle tickets)
* Admin (full control + analytics)

---

### 4.4 Notification System

* Trigger events:

  * New ticket assigned
  * New WhatsApp ticket
  * SLA breach warning
  * Status updates

#### Implementation:

* WebSocket (preferred)
* Fallback: polling (10–30s)
* Browser Notification API

---

### 4.5 Ticket Conversation System

* Threaded conversation per ticket
* Supports:

  * Internal notes (agent only)
  * Public replies (user/WA)

---

### 4.6 SLA & Priority Handling

* Define SLA rules:

  * Response time
  * Resolution time
* Visual indicators:

  * Countdown timer
  * Warning states

---

## 5. System Architecture

### 5.1 High-Level Flow

1. User submits ticket (web or WhatsApp)
2. Laravel API processes request
3. Store in MariaDB
4. Trigger:

   * Notification event
   * Queue job (WA reply / async tasks)
5. Frontend (Next.js) updates UI in real-time

---

### 5.2 WhatsApp Flow

1. WA webhook receives message
2. Laravel endpoint processes payload
3. Create/update ticket
4. Dispatch job:

   * Send reply via WA API

---

### 5.3 Key Components

* REST API (Laravel controllers)
* Queue workers (async processing)
* Notification system (events + broadcasting)
* Webhook handler (WhatsApp)

---

## 6. Database Design (High-Level)

Tables:

* users
* tickets
* ticket_messages
* ticket_logs
* notifications
* sla_rules

Optional:

* assets
* departments

---

## 7. API Design (High-Level)

### Ticket

* GET /tickets
* POST /tickets
* GET /tickets/{id}
* PUT /tickets/{id}
* POST /tickets/{id}/reply

### WhatsApp Webhook

* POST /webhook/whatsapp

### Notifications

* GET /notifications

---

## 8. Non-Functional Requirements

* Scalable (queue-based processing)
* Secure (auth, validation, webhook verification)
* Responsive UI (desktop-first)
* Modular backend structure
* Fault-tolerant (WA API failures handled via retry)

---

## 9. UI/UX Direction

* Minimal + structured layout
* Grid-based (inspired by uneven chessboard concept)
* Dashboard-centric:

  * Ticket overview
  * Priority highlights
* Fast interaction (keyboard-friendly optional)

---

## 10. Future Enhancements

* AI auto-response / suggestion
* Ticket classification (NLP)
* PWA (mobile-like experience)
* Voice-to-ticket input
* Advanced analytics dashboard
* Multi-channel support (Email, Telegram)

---

## 11. Deliverables Expected from Claude

Expand into:

1. Full system architecture diagram
2. Detailed database schema (fields, indexes, relations)
3. Laravel project structure (controllers, services, jobs)
4. Next.js frontend structure (pages, components)
5. WhatsApp API integration flow (webhook + send message)
6. Real-time notification architecture (WebSocket + fallback)
7. Queue & job design (retry, failure handling)
8. Step-by-step development roadmap
9. Security considerations (API + webhook)

---
