# Merha Attendance Tracker — Frontend

React 19 + Vite + TypeScript + Tailwind CSS v4 frontend integrated with the existing Attendance Tracker Express/MongoDB API.

## Quick Start

1. Configure and start the backend API (from the repo root). Ensure `.env` includes `PORT`, `MONGODB_URI`, `SECRET_KEY`, `ADMIN_ID`, `ADMIN_FULL_NAME`, `ADMIN_PASSWORD`, and `CLIENT_ORIGIN` (e.g. `http://localhost:5173`).
2. Copy the example env file if you need to customize the proxy target or API base URL:
   ```bash
   cp .env.example .env
   ```
   By default, Vite proxies `/api/*` requests to `http://localhost:5000`, avoiding CORS issues in local development.
3. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Vite dev server on `http://localhost:5173`
- `npm run build` — Type-check and build production bundle into `dist/`
- `npm run preview` — Preview the built bundle locally
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm test` — Run unit tests for validation, EAT timezone helpers, and CSV utilities

## Routes

### Public
- `/login` — Sign in with Student ID (`መርሐ/XXXX/YY`) or Admin ID

### Admin Portal (`role: "admin"`)
- `/admin` — Dashboard with KPIs, attendance charts, live EAT class window status, and recent activity
- `/admin/check-in` — Fast live check-in console with searchable student picker and ID format validation
- `/admin/students` — Student directory, search/filter/sort, CSV export, and enroll modal with auto-generated ID display
- `/admin/students/:studentId` — Student profile, assigned class schedule, quick check-in, and editable attendance history
- `/admin/attendance` — Full attendance records with filters, status cards, CSV export, edit modal, and delete confirmation
- `/admin/schedules` — Regular schedules & temporary overrides manager with visual timeline bars and live window badges

### Student Portal (`role: "user"`)
- `/student` — Overview with attendance KPIs, live class window status, breakdown chart, and recent sessions
- `/student/attendance` — Filterable personal attendance history with CSV export
- `/student/schedules` — My Class schedule and browse all class schedules
