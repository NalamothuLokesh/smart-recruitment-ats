# Smart ATS

> **Enterprise-Grade Smart Recruitment & Applicant Tracking System**

Smart ATS is a production-structured, full-stack recruitment platform engineered for high-velocity hiring teams, candidates, and administrators. Built with a modern, high-contrast React (Vite) frontend, an Express.js REST gateway, private Multer disk storage, and a normalized MySQL 8.0 relational database with strict role-based access control (RBAC).

---

## 📌 Table of Contents

- [Overview & About](#-overview)
- [Application UI Tour & Shell Architecture](#-application-ui-tour--shell-architecture)
- [Key Features](#-key-features)
- [Architecture & System Design](#-architecture--system-design)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Quick Start & Step-by-Step Setup](#-quick-start--step-by-step-setup)
- [Running the Application](#-running-the-application)
- [Synthetic Demo Credentials](#-synthetic-demo-credentials)
- [Automated Testing & Verification](#-automated-testing--verification)
- [Executive Hiring KPIs & Metrics](#-executive-hiring-kpis--metrics)
- [Teammate Division of Responsibility](#-teammate-division-of-responsibility)
- [API Contract Reference](#-api-contract-reference)

---

## 📖 Overview

Modern technical recruitment demands strict role separation, seamless candidate pipelines, transparent interview scorecards, and verifiable audit trails. **Smart ATS** delivers an enterprise recruitment suite featuring:

1. **Candidate Discovery & 1-Click Application**: Candidates can browse open requisitions, view salary ranges, and submit tailored applications with private disk-persisted PDF/DOCX resumes.
2. **6-Stage Recruiter Kanban Pipeline**: HR recruiters can visually transition candidate applications across stages (`APPLIED` ➔ `SCREENING` ➔ `INTERVIEW` ➔ `SELECTED` ➔ `OFFERED` ➔ `HIRED` or `REJECTED`) with automated validation.
3. **Virtual Interview Scheduler & Scorecards**: Schedule video rounds, track interviewer assignments, and record qualitative feedback with weighted numerical scores (1–5).
4. **Offer Generation & Pre-Hire Onboarding**: Generate formal employment contracts, manage candidate accept/decline responses, and track pre-hire checklist items.
5. **Real-Time Hiring Analytics**: Calculate executive KPIs including conversion rates, average time-to-hire, offer acceptance ratios, and SLA performance with safe zero-division fallbacks.
6. **System Administration & Audit Logs**: System administrators maintain granular governance over user accounts, role elevations, and persistent compliance audit trails.

---

## 🎨 Application UI Tour & Shell Architecture

Smart ATS delivers a cohesive, high-contrast developer-grade experience:

### 1. Dual-Theme Engine (GitHub Dark & Clean Light)
- **GitHub Dark (`#0d1117`)**: High-contrast, accessibility-focused dark palette with glowing accents and subtle ambient mesh glows.
- **Clean Light (`#F6F8FB`)**: Crisp, minimal light palette with high-readability typography.
- **Instant Toggle & System Preference**: Seamless switching between themes with zero layout shifts or flashing (`.no-transition`).

### 2. Universal Command Palette (`Ctrl+K` / `⌘K`)
- Rapid keyboard-driven navigation across all platform areas (Requisitions, Pipeline, Interviews, Offers, Analytics, Administration).
- Instant actions including theme switching and account management.

### 3. Collapsible Multi-Section Sidebar
- Persistent collapse/expand state remembered across sessions (`localStorage`).
- Categorized accordions for **Talent Discovery**, **Recruitment Pipeline**, and **Governance & Analytics**.
- Role-aware filtering: displays only pertinent operations to Candidates, HR Leads, and Administrators.
- Responsive mobile drawer with backdrop blur.

### 4. Glassmorphic Top Navigation Bar
- 68px glassmorphic header with brand emblem, search trigger, status indicators, and notification areas.
- Profile menu with user initials avatar, role badge, organization metadata, and secure sign-out.

---

## ✨ Key Features

- **⚡ 6-Stage Recruiter Kanban Workflow**: Frameless Kanban pipeline with search/filtering, stage transitions, mandatory audit notes, and inline PDF resume preview.
- **🔒 Enterprise RBAC & Security**: Strict JWT Bearer token authentication with role enforcement (`ADMIN`, `HR`, `CANDIDATE`), 6-digit email PIN registration modal, and OTP password reset.
- **📁 Multer Private Resume Vault**: Strict MIME-type checking (PDF, DOC, DOCX), 5MB payload limits, inline preview, authenticated download, transactional deletion with rollback, and zero public asset exposure.
- **↩️ Ethical Withdrawal & Reapplication**: Candidates can withdraw unreviewed applications within 24 hours (with optional reason), hide withdrawn cards, and reapply cleanly while HR retains full history.
- **📘 Interactive Swagger / OpenAPI 3.0 Docs**: Live API explorer at `http://localhost:5000/api-docs` and raw OpenAPI JSON at `/api-docs.json`.
- **📊 Mathematical Recruitment Analytics**: Real-time conversion funnel calculation with inclusive end-date filtering and zero-division safeguards.
- **📝 Automated Audit Trail**: Every stage change, offer decision, and withdrawal writes to an immutable database audit log.
- **🎯 1-Click Demo Account Quick-Fill**: Instant demo credential fill on the login screen for System Admin, HR Lead, and Candidate.

---

## 🏛️ Architecture & System Design

```mermaid
flowchart TD
    subgraph Client ["Frontend Shell (React 18 + Vite)"]
        UI_Nav["Glassmorphic Navbar & Command Palette (Ctrl+K)"]
        UI_Sidebar["Collapsible Application Sidebar"]
        UI_Guest["Public Job Board (/jobs)"]
        UI_Cand["Candidate Portal (/candidate)"]
        UI_HR["HR Pipeline & Operations (/pipeline, /interviews, /offers)"]
        UI_Admin["Admin Console (/admin)"]
        AuthCtx["AuthContext & ThemeContext"]
        ApiClient["src/api/client.js (Domain REST Client)"]
    end

    subgraph Server ["Backend API Layer (Express.js 4.x + RBAC)"]
        MW_Auth["requireAuth & requireRole (ADMIN, HR, CANDIDATE)"]
        MW_Upload["Multer Private Storage (MIME & 5MB Validation)"]
        
        API_Auth["/api/v1/auth"]
        API_Admin["/api/v1/admin"]
        API_Jobs["/api/v1/jobs"]
        API_Candidates["/api/v1/candidates"]
        API_Apps["/api/v1/applications"]
        API_Interviews["/api/v1/interviews"]
        API_Offers["/api/v1/offers"]
        API_Analytics["/api/v1/analytics"]
    end

    subgraph Storage ["Database & Private Storage"]
        DB[(MySQL 8.0+ Normalized Schema & Audit Logs)]
        UploadsDir[("backend/uploads/ Private Storage")]
    end

    UI_Guest --> AuthCtx
    UI_Cand --> AuthCtx
    UI_HR --> AuthCtx
    UI_Admin --> AuthCtx

    AuthCtx --> ApiClient
    ApiClient -->|REST JSON + Bearer JWT| MW_Auth

    MW_Auth --> API_Auth
    MW_Auth --> API_Admin
    MW_Auth --> API_Jobs
    MW_Auth --> API_Candidates
    MW_Auth --> API_Apps
    MW_Auth --> API_Interviews
    MW_Auth --> API_Offers
    MW_Auth --> API_Analytics

    API_Candidates --> MW_Upload --> UploadsDir
    API_Jobs --> DB
    API_Apps --> DB
    API_Interviews --> DB
    API_Offers --> DB
    API_Analytics --> DB
    API_Admin --> DB
```

---

## 💻 Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Framework** | React 18, Vite 6, React Router DOM 6 |
| **Design System & Styling**| Tailwind CSS, Custom CSS Variables, Lucide Icons |
| **Backend Runtime** | Node.js (v18+), Express.js 4.x |
| **Authentication & Security**| JWT (JSON Web Tokens), bcryptjs, Role-Based Access Control (RBAC) |
| **File Storage** | Multer Private Disk Storage (MIME validated, non-public directory) |
| **Database** | MySQL 8.0+ (InnoDB, UTF8mb4, Normalized Schema) |
| **Testing Suite** | Jest 29, Supertest 7 |

---

## 📂 Project Structure

```text
E:\SR&ATS\
├── backend/
│   ├── config/              # MySQL connection pool & environment setup
│   ├── controllers/         # Business logic (Jobs, Applications, Interviews, Offers, Analytics)
│   ├── middleware/          # requireAuth, requireRole, Multer file upload filters
│   ├── routes/              # Express API routers (v1 endpoints)
│   ├── uploads/             # Private resume disk storage (excluded from public web)
│   └── server.js            # Express application entrypoint
├── database/
│   ├── migrations/          # Numbered, tracked SQL schema migrations
│   ├── migrationRunner.js   # Applies pending migrations without reseeding data
│   └── seed/                # seed_data.sql & automated synthetic seeder
├── docs/                    # API specifications, permission matrix, work distribution
├── frontend/
│   ├── src/
│   │   ├── api/             # client.js (Axios REST client with JWT interceptor)
│   │   ├── components/      # Common UI components (Navbar, Sidebar, CommandPalette, ThemeToggle)
│   │   ├── context/         # AuthContext.jsx, ThemeContext.jsx
│   │   ├── modules/         # Domain views (Candidate, HR Pipeline, Interviews, Admin, Analytics)
│   │   ├── App.jsx          # Root application shell with collapsible sidebar & router
│   │   ├── App.css          # Application design system & responsive layout
│   │   └── index.css        # Themed CSS variables, base resets, scrollbar, dark mode bridge
│   ├── index.html           # Inter & JetBrains Mono font links, meta headers
│   └── vite.config.js       # Vite configuration with backend proxy
├── tests/
│   └── backend/             # Jest & Supertest automated RBAC and pipeline test suite
└── package.json             # Root orchestration scripts
```

---

## ⚡ Quick Start & Step-by-Step Setup

### Prerequisites
- **Node.js**: v18.0.0 or higher (`node -v`)
- **npm**: v9.0.0 or higher (`npm -v`)
- **MySQL**: 8.0+ running locally or in Docker.

---

### Step 1: Install Dependencies
From the repository root:
```bash
# 1. Install root dependencies
npm install

# 2. Install backend dependencies
cd backend && npm install

# 3. Install frontend dependencies
cd ../frontend && npm install
cd ..
```

---

### Step 2: Configure Environment Variables
Copy the template files:
```bash
# Backend environment configuration
cp backend/.env.example backend/.env

# Frontend environment configuration
cp frontend/.env.example frontend/.env
```

Ensure `backend/.env` points to your MySQL database:
```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=smart_ats_db

JWT_SECRET=production_grade_super_secret_ats_jwt_signing_key_2026
JWT_EXPIRES_IN=24h
UPLOAD_DIR=./uploads
CLIENT_URL=http://localhost:5173
```

---

### Step 3: Initialize the Database with Demo Data
```bash
npm run db:seed
```
This command is for a fresh local setup or when you intentionally want to reset local data. It will:
1. Ensure the `smart_ats_db` database exists with `utf8mb4_unicode_ci` encoding.
2. Apply all pending numbered migrations.
3. Reset and populate synthetic test accounts, jobs, applications, interviews, and onboarding tasks.

To update an existing database schema while preserving its data, run:
```bash
npm run db:migrate
```

---

## 🏃 Running the Application

### 1. Start Backend Development Server (Port 5000)
```bash
cd backend
npm run dev
# Server boots on http://localhost:5000 (API at http://localhost:5000/api/v1)
```

### 2. Start Frontend Development Server (Port 5173)
```bash
cd frontend
npm run dev
# Frontend boots on http://localhost:5173
```

Open your browser at:
- **Web App**: **`http://localhost:5173`**
- **REST API**: **`http://localhost:5000/api/v1`**
- **Swagger UI (Interactive API Docs)**: **`http://localhost:5000/api-docs`** (`http://localhost:5000/api-docs.json`)

---

## 🔐 Synthetic Demo Credentials

All seeded demo accounts share the standard password: **`Password123!`**

| Role | Email | Password | Permissions & Views Accessible |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin@qveto.io` | `Password123!` | Full Admin Console (`/admin`), User Directory, Role Alterations, System Audit Logs, Analytics. |
| **HR Lead** | `hr@qveto.io` | `Password123!` | Job Management (`/hr/jobs`), Candidate Pipeline (`/pipeline`), Interviews (`/interviews`), Offers (`/offers`), Analytics (`/analytics`). |
| **Candidate 1** | `alex.rivera@example.com` | `Password123!` | Candidate Portal (`/candidate`), Stage Tracker, Resume Vault, Offer Acceptance (`OFFERED` stage). |
| **Candidate 2** | `elena.rostova@example.com` | `Password123!` | Candidate Portal (`/candidate`), Applied to Lead Cloud DevOps (`SELECTED` stage). |
| **Candidate 3** | `priya.sharma@example.com` | `Password123!` | Candidate Portal (`/candidate`), Interview Scheduled (`INTERVIEW` stage). |

*(Note: The login page includes 1-click Quick-Fill buttons for instant demo switching).*

---

## 🧪 Automated Testing & Verification

The test suite validates RBAC security, state machine transitions, offer/withdrawal workflows, resume deletion safety, and analytics calculations:

```bash
# Run backend Jest tests from root (22/22 passing)
npm run test:backend

# Run frontend unit tests (5/5 passing)
npm --prefix frontend test

# Build frontend for production
npm run frontend:build
```

Key test scenarios:
1. **Unauthorized Role Denial (401 / 403)**: Asserts that candidates and unauthenticated requests are rejected from administrative or recruiter endpoints.
2. **Valid Stage Transition + Mandatory Audit Log**: Confirms that stage promotions persist an immutable record into `application_audit_logs`.
3. **Hiring Analytics Empty-State Safety**: Guarantees zero-division safety and absence of `NaN` or `Infinity` when calculating recruitment rates.
4. **Withdrawals, Reapplication & Offer Decisions**: Verifies 24h withdrawal window, dismissal, trigger-guarded reapplication, and cross-candidate offer protection.
5. **Transactional Resume Deletion**: Confirms owner-only deletion and automatic file rollback if the database operation fails.

---

## 📊 Executive Hiring KPIs & Metrics

The analytics engine (`GET /api/v1/analytics/summary`) computes exact recruitment metrics:

<!-- | KPI Metric | Exact Mathematical Formula / Denominator | Safe Fallback |
| :--- | :--- | :---: |
| **Total Open Jobs** | $\text{COUNT}(\text{jobs where status} = \text{'PUBLISHED'})$ | `0` |
| **Application Volume** | $\text{COUNT}(\text{applications in filtered scope})$ | `0` |
| **Applied to Screening Rate** | $\left(\frac{\text{Applications reaching SCREENING}}{\text{Total APPLIED}}\right) \times 100$ | `0.0%` |
| **Screening to Interview Rate**| $\left(\frac{\text{Applications reaching INTERVIEW}}{\text{Applications reaching SCREENING}}\right) \times 100$ | `0.0%` |
| **Interview to Selected Rate** | $\left(\frac{\text{Applications reaching SELECTED}}{\text{Applications reaching INTERVIEW}}\right)\times 100$ | `0.0%` |
| **Selected to Offered Rate** | $\left(\frac{\text{Applications reaching OFFERED}}{\text{Applications reaching SELECTED}}\right)\times 100$ | `0.0%` |
| **Average Time-to-Hire (Days)**| $\mathrm{AVG}\left(\mathrm{DATEDIFF}(\text{offer.responded\_at}, \text{application.applied\_at})\right)$
| **Offer Acceptance Rate** | $\left(\frac{\text{Offers ACCEPTED}}{\text{Total Offers ISSUED}}\right) \times 100$ | `0.0%` |
| **Notification Delivery SLA** | $\left(\frac{\text{Notifications SENT or SIMULATED}}{\text{Total Notifications Recorded}}\right) \times 100$ | `100.0%` |

--- -->
| KPI Metric | Exact Mathematical Formula / Denominator | Safe Fallback |
| :--- | :--- | :--- |
| **Total Open Jobs** | $\text{COUNT}(\text{jobs where status} = \text{'PUBLISHED'})$ | `0` |
| **Application Volume** | $\text{COUNT}(\text{applications in filtered scope})$ | `0` |
| **Applied to Screening Rate** | $\left(\frac{\text{Applications reaching SCREENING}}{\text{Total APPLIED}}\right) \times 100$ | `0.0%` |
| **Screening to Interview Rate** | $\left(\frac{\text{Applications reaching INTERVIEW}}{\text{Applications reaching SCREENING}}\right) \times 100$ | `0.0%` |
| **Interview to Selected Rate** | $`\left(\frac{\text{Applications reaching SELECTED}}{\text{Applications reaching INTERVIEW}}\right) \times 100`$ | `0.0%` |
| **Selected to Offered Rate** | $`\left(\frac{\text{Applications reaching OFFERED}}{\text{Applications reaching SELECTED}}\right) \times 100`$ | `0.0%` |
| **Average Time-to-Hire (Days)** | $`\mathrm{AVG}\left(\mathrm{DATEDIFF}(\text{offer.responded\_at}, \text{application.applied\_at})\right)`$ for status = `ACCEPTED` | `0.0` |
| **Offer Acceptance Rate** | $\left(\frac{\text{Offers ACCEPTED}}{\text{Total Offers ISSUED}}\right) \times 100$ | `0.0%` |
| **Notification Delivery SLA** | $\left(\frac{\text{Notifications SENT or SIMULATED}}{\text{Total Notifications Recorded}}\right) \times 100$ | `100.0%` |
```[cite: 2]

## 👥 Teammate Division of Responsibility

- **Lokesh Chowdary Nalamothu (Team Lead & Principal Architect Main Branch)**: Core Express/MySQL backend, migrations, RBAC/JWT security, resume vault & fallback PDFs, Email PIN & Forgot Password OTP, Swagger UI (`/api-docs`), Qveto rebrand, Jest tests & PR integration.
- **Meghana (Member 1 — Candidate Experience & Privacy)**: `CandidateDashboard.jsx`, resume vault, 24h withdrawal & reapply workflow, offer preview modal, interview calendar export (`interviewUtils.js`), and tests.
- **Mallikarjun Chary (Member 2 — Job Discovery & Requisitions)**: `PublicJobBoard.jsx`, `JobManagementPage.jsx`, requisition CRUD & lifecycle visibility rules.
- **Deepanshu Bhatt (Member 3 — Recruitment Pipeline & Analytics)**: `HrPipelineBoard.jsx` (6-stage Kanban, inline resume preview modal & API) and `HiringAnalyticsPage.jsx` (inclusive end-date filter & error banner).
- **Shubham (Member 4 — Administration & Operations)**: `AdminDashboard.jsx`, user/role management, audit log viewer, RBAC verification console, interview scorecards, offer generator & onboarding tracker.

---

## 🔌 API Contract Reference

Interactive OpenAPI 3.0.3 documentation with **39 operations across 33 paths** is served live at `http://localhost:5000/api-docs` (raw spec: `/api-docs.json`). Key routes include:

| Method | Endpoint | Description | Role Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Service liveness check | Public |
| `POST` | `/api/v1/auth/register` | Register candidate account (with PIN check) | Public |
| `POST` | `/api/v1/auth/send-verification-otp` | Send 6-digit registration email PIN | Public |
| `POST` | `/api/v1/auth/verify-pin` | Verify 6-digit email PIN | Public |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset OTP | Public |
| `POST` | `/api/v1/auth/reset-password` | Verify OTP & set new password | Public |
| `POST` | `/api/v1/auth/login` | Authenticate user & issue JWT | Public |
| `GET` | `/api/v1/auth/me` | Fetch authenticated user profile | Authenticated |
| `GET` | `/api/v1/jobs` | Browse published or managed jobs | Public / HR / Admin |
| `POST` | `/api/v1/jobs` | Create new job requisition | HR / Admin |
| `POST` | `/api/v1/candidates/resume` | Upload private resume (PDF/DOC/DOCX, 5MB) | Candidate |
| `GET` | `/api/v1/candidates/resume/:id/preview` | Inline private resume preview | Owner / HR / Admin |
| `GET` | `/api/v1/candidates/resume/:id/download` | Secure private resume download | Owner / HR / Admin |
| `DELETE`| `/api/v1/candidates/resume/:id` | Delete own resume & stored file | Candidate |
| `POST` | `/api/v1/applications` | Submit job application with resume | Candidate |
| `GET` | `/api/v1/applications/my` | View own applications & timeline | Candidate |
| `PATCH`| `/api/v1/applications/:id/withdraw` | Withdraw unreviewed app (24h window) | Candidate |
| `PATCH`| `/api/v1/applications/:id/dismiss` | Hide withdrawn application card | Candidate |
| `GET` | `/api/v1/applications` | Fetch filtered pipeline applications | HR / Admin |
| `PATCH`| `/api/v1/applications/:id/stage` | Transition stage + audit log | HR / Admin |
| `POST` | `/api/v1/interviews` | Schedule interview round | HR / Admin |
| `POST` | `/api/v1/offers` | Issue employment offer | HR / Admin |
| `PATCH`| `/api/v1/offers/:id/respond` | Accept or decline offer | Candidate |
| `GET` | `/api/v1/analytics/summary` | Fetch executive hiring KPIs | HR / Admin |
| `GET` | `/api/v1/admin/users` | List all system accounts | Admin |
| `GET` | `/api/v1/admin/audit-logs` | Fetch system audit log trail | Admin |

---


