# Online Interview and Recruitment Management System (OIRMS)

A complete, production-ready full-stack recruitment and live technical interview platform built with **React 18 (Vite)**, **Node.js / Express**, **Socket.io**, **MySQL 8 (Sequelize ORM)**, **WebRTC (`simple-peer`)**, and **Monaco Editor**.

---

## Key Features

- **Authentication & RBAC**: JWT access + refresh token rotation with reuse detection, bcrypt password hashing, email verification, forgot/reset password, rate limiting, and strict role-based guards (`admin`, `recruiter`, `interviewer`, `candidate`).
- **Company & Job Management**: Company profile + logo upload, job CRUD with customizable hiring pipelines, required skills, salary/experience ranges, and open/draft/closed statuses.
- **Candidate Portal & Resume Parsing**: Education/experience/skills profile, PDF/DOCX resume upload (magic-byte verified, max 5 MB) with automatic text extraction (`pdf-parse` / `mammoth`) and skill detection, job search with filters/pagination, one-click apply with duplicate prevention, and stage tracker.
- **Application Screening & Kanban**: Automatic 0–100 resume-to-job match score with detailed breakdown, interactive drag-and-drop Kanban pipeline board, bulk stage actions, internal notes/tags, and RFC 4180 CSV export.
- **Interview Scheduling & Reminders**: Conflict detection for both interviewers and candidates, interviewer availability slots, candidate confirm/reschedule requests, email invites with `.ics` calendar attachments, and automated 24h / 1h reminders via `node-cron`.
- **Live Interview Room**: Authenticated, time-windowed unique room links; WebRTC video/audio with mute, camera toggle, screen share, and fallback link; real-time Socket.io chat; collaborative Monaco code editor synced in real time with sandbox execution; interviewer sidebar with candidate resume, private notes, question bank picker, and live timer.
- **Question Bank & Pre-Screen Assessments**: Categorized coding/MCQ/system-design questions, timed MCQ assessments with single-attempt enforcement, tab-switch anti-cheat counter, and auto-grading.
- **Evaluations, PDF Offers & Analytics**: Structured 1–5 competency feedback forms, multi-round scorecards, PDFKit offer letter generation + online accept/decline, Recharts analytics dashboards computed from live SQL queries, real-time Socket.io notifications, and admin audit logs.

---

## Architecture & Diagrams

Mermaid diagrams are located in `/docs`:
- [ER Diagram](docs/er-diagram.md)
- [System Architecture](docs/architecture.md)
- [Use-Case Diagram](docs/use-case-diagram.md)
- [Sequence Diagram (Apply -> Schedule -> Interview -> Offer)](docs/sequence-diagram.md)
- [Postman Collection](docs/postman-collection.json)

---

## Project Structure

```text
├── client/                  # React 18 + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/      # Reusable UI, layout, and live interview room panels
│   │   ├── context/         # Auth, Theme, and Socket.io notification providers
│   │   ├── hooks/           # Custom hooks (useAuth, useDebounce, useToast)
│   │   ├── pages/           # Role dashboards, Kanban, Scheduler, Room, Reports
│   │   ├── services/        # Axios API client with automatic JWT refresh
│   │   └── __tests__/       # Vitest + React Testing Library specs
├── server/                  # Node.js + Express + Socket.io backend
│   ├── src/
│   │   ├── config/          # Env, Sequelize DB, Winston logger, Nodemailer, Swagger
│   │   ├── controllers/     # REST request handlers
│   │   ├── middleware/      # JWT auth, RBAC, Zod validation, Multer, rate-limit
│   │   ├── migrations/      # 26 ordered Sequelize migrations
│   │   ├── models/          # Sequelize models and associations
│   │   ├── routes/          # Versioned /api/v1 endpoints
│   │   ├── seeders/         # Initial demo seed data
│   │   ├── services/        # Scoring, scheduling, code execution, cron, analytics
│   │   ├── sockets/         # /notifications and /interview Socket.io namespaces
│   │   ├── tests/           # Jest + Supertest unit and integration tests
│   │   └── utils/           # PDFKit offer generator, ICS, CSV, resume parser
├── docs/                    # Mermaid diagrams, Postman collection, screenshots
├── docker-compose.yml       # Full stack: MySQL 8 + Express API + Nginx React client
└── .env.example             # Environment variable template
```

---

## Demo Login Credentials (After Seeding)

All seeded accounts share the password: `Password@123`

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@oirms.dev` | `Password@123` |
| **Recruiter 1** | `recruiter1@oirms.dev` | `Password@123` |
| **Recruiter 2** | `recruiter2@oirms.dev` | `Password@123` |
| **Interviewer 1** | `interviewer1@oirms.dev` | `Password@123` |
| **Interviewer 2** | `interviewer2@oirms.dev` | `Password@123` |
| **Interviewer 3** | `interviewer3@oirms.dev` | `Password@123` |
| **Candidates (1–10)** | `candidate1@oirms.dev` through `candidate10@oirms.dev` | `Password@123` |

---

## Setup Instructions

### 1. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` to configure:
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (MySQL 8 credentials)
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (strong random secrets in production)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (optional; if omitted, emails are logged via Nodemailer JSON transport so local testing works without an SMTP server)
- `JUDGE0_API_URL`, `JUDGE0_API_KEY`, `JUDGE0_API_HOST` (optional; if omitted, JavaScript executes natively in an isolated Node `vm` with a 3s timeout, and Python runs via host `python3 -I` if installed; set Judge0 CE URL for Java/C++ execution)

### 2. Option A: Run with Docker Compose (Recommended)

```bash
docker-compose up --build -d
```

Seed the database on first run:
```bash
docker exec -it oirms-server npx sequelize-cli db:seed:all
```

Access:
- **Frontend**: `http://localhost:8080`
- **Backend API**: `http://localhost:5000/api/v1`
- **Swagger API Docs**: `http://localhost:5000/api/docs`

### 3. Option B: Local Development Setup (MySQL 8 + Node 20+)

1. Create MySQL database and user:
   ```sql
   CREATE DATABASE oirms_db;
   CREATE USER 'oirms_user'@'localhost' IDENTIFIED BY 'oirms_strong_password_123';
   GRANT ALL PRIVILEGES ON oirms_db.* TO 'oirms_user'@'localhost';
   FLUSH PRIVILEGES;
   ```
2. Install dependencies, migrate, and seed:
   ```bash
   cd server
   npm install
   npm run migrate
   npm run seed
   npm run dev
   ```
3. In a second terminal, start the React frontend:
   ```bash
   cd client
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`.

---

## Running Automated Tests

- **Backend (Jest + Supertest + in-memory SQLite)**:
  ```bash
  cd server
  npm test
  ```
- **Frontend (Vitest + React Testing Library)**:
  ```bash
  cd client
  npm test
  ```

---

## Production Deployment Notes (VPS / Render / Railway)

1. Provision a managed **MySQL 8** database (e.g., Railway MySQL, AWS RDS, or DigitalOcean Managed DB).
2. Set all required production environment variables (`NODE_ENV=production`, strong `JWT_*` secrets, `CLIENT_URL`, `SERVER_URL`, SMTP credentials, and optional Judge0 + TURN server config).
3. Deploy `/server` (`npm start` after `npx sequelize-cli db:migrate`) and attach persistent volume storage for `/app/uploads` (or mount S3/persistent disk).
4. Build `/client` (`npm run build`) with `VITE_API_URL` and `VITE_SOCKET_URL` pointing to your backend domain, and serve `/client/dist` via Nginx, Vercel, or Render Static Site.

---

## Manual End-to-End Test Checklist

- **Candidate Journey**:
  1. Register or login as `candidate1@oirms.dev` -> Update profile skills & upload a PDF/DOCX resume -> Verify parsed skills appear.
  2. Browse `/jobs` with filters -> Open a job -> Click **Apply Now** -> Verify application appears in `/candidate/applications` with match score.
  3. Confirm scheduled interview in `/interviews/schedule` -> Join `/interviews/room/:token` -> Test video/chat/Monaco code run.
  4. Review offer at `/offers/:id` -> Download PDF -> Click **Accept Offer** -> Verify status changes to `accepted` and stage moves to `Hired`.
- **Recruiter Journey**:
  1. Login as `recruiter1@oirms.dev` -> Update company profile & logo -> Create a new job posting.
  2. Open job Kanban (`/recruiter/jobs/:id/kanban`) -> Drag candidate between stages -> Edit internal notes/tags -> Export CSV.
  3. Schedule interview from `/interviews/schedule` -> Verify conflict detection blocks overlapping slots.
  4. View candidate scorecard -> Generate & send PDF offer letter.
- **Interviewer Journey**:
  1. Login as `interviewer1@oirms.dev` -> Manage weekly availability slots.
  2. Enter live interview room -> Load a question from sidebar -> Save private notes -> Complete session & submit structured 1–5 feedback.
- **Admin Journey**:
  1. Login as `admin@oirms.dev` -> Toggle user/company active status -> Create a new staff user -> Inspect `/reports` Recharts analytics and audit logs.

---

## Future Enhancements

- **AI Interview Question Generation**: Dynamically generate role- and difficulty-tailored coding and behavioral questions using an LLM API based on the job description and candidate resume.
- **ML-Based Resume Ranking**: Semantic embedding similarity (e.g., sentence-transformers / vector search) to complement deterministic skill-overlap scoring.
- **Automated Proctoring & Recording**: Optional browser webcam face-presence checks, full-screen enforcement during pre-screen assessments, and cloud media recording storage for interview playback.
