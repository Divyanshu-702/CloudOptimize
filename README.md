# CloudOptimize – Cloud VM Optimization & Cost Management Platform

> **"Optimize your cloud. Reduce your costs."**

CloudOptimize is an enterprise-grade SaaS platform built for DevOps engineers, cloud administrators, and FinOps leads to monitor virtual machines across multi-cloud environments (AWS, GCP, Azure, and DigitalOcean), automate rightsizing opportunities, track infrastructure spend, and enforce governance.

---

## Table of Contents
1. [Project Overview](#project-overview)
2. [Key Features](#key-features)
3. [Technology Stack](#technology-stack)
4. [Architecture & Design System](#architecture--design-system)
5. [Folder Structure](#folder-structure)
6. [Demo Accounts & Roles](#demo-accounts--roles)
7. [Installation & Local Setup](#installation--local-setup)
8. [Database & Prisma ORM](#database--prisma-orm)
9. [REST API Documentation](#rest-api-documentation)
10. [Real-Time Monitoring (Socket.IO)](#real-time-monitoring-socketio)
11. [Troubleshooting & FAQ](#troubleshooting--faq)
12. [Deployment Instructions](#deployment-instructions)

---

## 1. Project Overview

Modern cloud infrastructure often incurs 30–45% unnecessary spend due to overprovisioned CPU/RAM, idle test nodes, and unattached disks. CloudOptimize provides:
- Continuous VM telemetry ingestion.
- Dynamic optimization algorithms detecting overprovisioned, underprovisioned, and idle instances.
- Automated what-if rightsizing workflows with immediate cost recalculation.
- Historical audit logs and compliance reports downloadable in CSV format.
- Real-time performance heatmaps for load intensity visualization.

---

## 2. Key Features

- **Dynamic Executive Dashboard**: Dynamic KPI calculations from live database records: Total VMs, Running/Stopped/Warning/Critical counts, Monthly Cost in Indian Rupees (₹), Potential Savings, and Optimization Benchmark Score.
- **Resource Utilization Heatmap**: Visual color-coded matrix displaying real-time VM stress levels across CPU, RAM, Storage, and Combined load, plus a 24-hour hourly intensity view.
- **Full VM Lifecycle Management**: Add, Edit, Delete, Start, Stop, and Inspect VMs with telemetry metrics.
- **Automated Rightsizing & Optimization Engine**:
  - Downsize VM (CPU < 25%)
  - Reduce RAM (RAM < 30%)
  - Stop Idle (CPU < 15% & RAM < 20%)
  - Storage Optimization (Storage < 30%)
  - Scale Up (CPU > 85%)
- **Cost Analysis & FinOps Projections**:
  - Hourly, Daily (hourly × 24), Monthly (hourly × 24 × 30), and Yearly (hourly × 24 × 365) projections.
  - Multi-cloud spend breakdowns by provider and region.
- **Audit History & Activity Logs**: Immutable log of VM operations, optimization actions, and status updates.
- **Executive Reports & CSV Export**: Generate and download on-demand infrastructure reports.
- **Notification Hub**: Real-time alerts for critical load, budget thresholds, and cost anomalies with read/unread status.
- **Admin Panel & RBAC**: User administration, role upgrading/downgrading, account activation/deactivation, and optimization rules.

---

## 3. Technology Stack

### Frontend
- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router DOM (v7)
- **Data Visualization**: Recharts (Area, Line, Bar, Pie charts)
- **Icons**: Lucide React
- **HTTP Client**: Axios with JWT Bearer Interceptors
- **Real-Time Client**: Socket.IO Client

### Backend
- **Runtime**: Node.js + Express.js
- **API Architecture**: RESTful JSON API
- **Authentication**: JSON Web Tokens (JWT) + bcryptjs password hashing
- **Real-Time Engine**: Socket.IO server emitting simulated VM telemetry
- **Database Engine**: Prisma ORM schema + MySQL / transactional JSON-backed active persistence store
- **Seed Scripts**: Prisma seed script (`tsx prisma/seed.ts`)

---

## 4. Architecture & Design System

The system follows a separation of concerns with full-stack capabilities:
- **Express Backend Server** (`server.ts`) handles API routes (`/api/*`), Socket.IO real-time monitoring, and mounts Vite middleware in development.
- **Clean UI Shell**: Dark slate sidebar (`#020617` / `#0f172a`) paired with modern enterprise components, status badges, and subtle borders.
- **Zero Pill / Anti-Slop Discipline**: Rectangular rounded cards, semantic colors (`#10b981` running, `#f59e0b` warning, `#f43f5e` critical), and professional monospace data indicators.

---

## 5. Folder Structure

```
cloud-optimize/
├── .env.example              # Environment variables template
├── index.html                # Application entry HTML
├── metadata.json             # App metadata & capabilities
├── package.json              # NPM dependencies & scripts
├── tsconfig.json             # TypeScript configuration
├── vite.config.ts            # Vite & Tailwind configuration
├── server.ts                 # Full-stack Express + Vite + Socket.IO entry point
│
├── prisma/
│   ├── schema.prisma         # Prisma ORM schema (MySQL / SQLite)
│   └── seed.ts               # Database seeder script
│
├── server/
│   ├── controllers/          # API route controllers
│   ├── db/
│   │   └── database.ts       # Database layer, bcrypt hashing & seed logic
│   ├── middleware/
│   │   └── auth.ts           # JWT verification & RBAC authorization
│   ├── routes/
│   │   └── api.ts            # Express API router definitions
│   └── services/
│       └── monitoringService.ts # Socket.IO telemetry simulation
│
└── src/
    ├── main.tsx              # React client root
    ├── App.tsx               # Client routes & layout shell
    ├── index.css             # Tailwind CSS imports
    ├── types/                # Domain TypeScript interfaces
    ├── context/
    │   ├── AuthContext.tsx   # Authentication, JWT, and session state
    │   └── AppContext.tsx    # Global VM fleet, KPIs, and socket listener
    ├── services/
    │   └── api.ts            # Axios client with interceptors
    ├── components/
    │   ├── Sidebar.tsx       # Navigation sidebar with role display
    │   ├── Header.tsx        # Search, notification panel, and user profile
    │   ├── HeatmapCard.tsx   # Color-coded VM load intensity matrix
    │   ├── StatCard.tsx      # Reusable KPI metric card
    │   ├── StatusBadge.tsx   # Semantic status badges
    │   ├── VmFormModal.tsx   # Add/Edit VM modal
    │   ├── OptimizationModal.tsx # Confirmation modal for applying rightsizing
    │   └── Toast.tsx         # Toast notification component
    └── pages/
        ├── Login.tsx         # Sign-in page with quick demo switcher
        ├── Register.tsx      # Account creation page with strength meter
        ├── Dashboard.tsx     # Executive analytics dashboard
        ├── VMManagement.tsx  # VM fleet table, search, filters & CRUD
        ├── VMDetails.tsx     # Granular VM telemetry & historical charts
        ├── Optimization.tsx  # Rightsizing recommendation engine
        ├── CostAnalysis.tsx  # Multi-cloud FinOps spending analysis
        ├── History.tsx       # Audit log & activity timeline
        ├── Reports.tsx       # Executive reports & CSV downloads
        ├── Admin.tsx         # User management & system settings
        └── Settings.tsx      # User profile, notifications & budget limits
```

---

## 6. Demo Accounts & Roles

The system comes pre-seeded with 4 user accounts featuring hashed passwords:

| Email | Password | Role | Permissions |
| :--- | :--- | :--- | :--- |
| `admin@cloudoptimize.com` | `admin123` | **ADMIN** | Full administrative rights: Manage Users, Manage VMs, Delete VMs, Apply Optimizations, View Analytics & Reports, System Settings. |
| `manager@cloudoptimize.com` | `manager123` | **MANAGER** | Manage VMs, Start/Stop nodes, Apply Optimizations, Generate Reports, View Analytics. |
| `user@cloudoptimize.com` | `user123` | **USER** | View Dashboard, Inspect VMs, View Recommendations, View Cost Analytics. |
| `viewer@cloudoptimize.com` | `user123` | **VIEWER** | Read-only access to metrics, telemetry, and fleet inventory. |

*Quick login buttons are available on `/login` to test each role seamlessly.*

---

## 7. Installation & Local Setup

### Prerequisites
- Node.js 18+ or 20+
- npm or bun

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Ensure `PORT=3000` and `JWT_SECRET` are configured.

### 3. Seed Database
Seed initial users, virtual machines, telemetry, notifications, and reports:
```bash
npm run seed
```

### 4. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 8. Database & Prisma ORM

The Prisma configuration (`prisma/schema.prisma`) specifies models for:
- `User` (id, email, password hash, role, organization, status)
- `VM` (name, provider, region, cores, RAM, storage, hourlyCost, status, priority)
- `VMMetric` (cpuUsage, ramUsage, storageUsage, network, timestamp)
- `OptimizationRecommendation` (type, category, priority, currentConfig, recommendedConfig, potentialSavingsMonthly)
- `OptimizationAction` (actionType, executedBy, executedAt, monthlySavings)
- `CostRecord` (hourlyCost, dailyCost, monthlyCost, recordedAt)
- `ActivityLog` (action, user, status, details, timestamp)
- `Notification` (title, message, type, read, createdAt)
- `Report` (title, type, summary, metricsJson, fileSize, generatedDate)

For MySQL deployments:
```bash
npx prisma generate
npx prisma migrate dev --name init
npm run seed
```

---

## 9. REST API Documentation

All protected endpoints require an `Authorization: Bearer <JWT_TOKEN>` header.

### Authentication
- `POST /api/auth/register` – Register new user account.
- `POST /api/auth/login` – Validate credentials and issue JWT.
- `GET /api/auth/me` – Return current authenticated user profile.

### Virtual Machines
- `GET /api/vms` – Query VMs with optional search, provider, and status filters.
- `GET /api/vms/:id` – Fetch single VM details and telemetry.
- `POST /api/vms` – Create a new VM.
- `PUT /api/vms/:id` – Update VM specifications.
- `DELETE /api/vms/:id` – Delete VM (ADMIN only).
- `PATCH /api/vms/:id/start` – Power on VM.
- `PATCH /api/vms/:id/stop` – Power off VM.

### Optimization Engine
- `GET /api/optimization` – Retrieve dynamic rightsizing recommendations.
- `POST /api/optimization/:id/apply` – Apply recommendation, resize VM, record savings, and update audit log.
- `POST /api/optimization/:id/ignore` – Dismiss recommendation.

### Analytics & Costs
- `GET /api/analytics/dashboard` – Dynamic calculations for total VMs, spend, and score.
- `GET /api/analytics/cost` – Financial breakdown by provider, region, and daily/monthly/yearly costs.
- `GET /api/analytics/utilization` – Telemetry averages across 24h, 7d, and 30d.

### Audit & Governance
- `GET /api/history` – Query system activity logs.
- `GET /api/reports` – List generated enterprise reports.
- `GET /api/reports/:id/download` – Download report CSV file.
- `GET /api/notifications` – List user notifications.
- `PATCH /api/notifications/:id/read` – Mark notification as read.
- `POST /api/notifications/read-all` – Mark all notifications read.
- `DELETE /api/notifications/clear` – Remove all notifications.

### User Management (Admin Only)
- `GET /api/users` – List organization users.
- `POST /api/users` – Invite/create user.
- `PATCH /api/users/:id/role` – Update user role (`ADMIN`, `MANAGER`, `USER`, `VIEWER`).
- `PATCH /api/users/:id/status` – Toggle user active/deactivated state.
- `DELETE /api/users/:id` – Remove user.

---

## 10. Real-Time Monitoring (Socket.IO)

The backend runs a background telemetry service (`server/services/monitoringService.ts`) that broadcasts live metric updates every 3 seconds over WebSockets. The frontend `AppContext` listens for:
- `vm:telemetry` – Realistic CPU and RAM fluctuations.
- `vm:alert` – High load and critical threshold triggers.
- `dashboard:kpis` – Updated fleet averages without needing a manual browser refresh.

---

## 11. Troubleshooting & FAQ

**Q: Why do I see a 401 Unauthorized error?**  
A: Your JWT token may have expired. Sign out and sign in using one of the demo buttons on the `/login` page.

**Q: Can I run this without an active MySQL server?**  
A: Yes. The included database layer (`server/db/database.ts`) automatically falls back to an active file-backed persistent database (`data/cloudoptimize_db.json`) while maintaining full SQL-like query contracts.

**Q: How do I change the currency format?**  
A: All costs are formatted in Indian Rupees (₹) according to standard cloud pricing conventions (e.g., `₹42,850/mo`).

---

## 12. Deployment Instructions

### Production Build
```bash
npm run build
npm start
```
The Express server serves the compiled frontend assets from `dist/` and runs the REST API and Socket.IO server on port 3000.

---

*CloudOptimize – Enterprise Cloud VM Optimization & Cost Management Platform.*
