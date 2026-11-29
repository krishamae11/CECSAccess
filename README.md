# CECSAccess: College Equipment Access and Service Management System

**Purpose:** Qualified CEC students request to use selected college equipment (PCs, projectors, AutoCAD workstations, welding machines) without an instructor present. Staff review requests, assign units, and record condition, usage, incidents and maintenance.

**Live app:** `TODO: paste the client .vercel.app URL`  
**Live API:** `TODO: paste the server .vercel.app URL`

**Team:** Princess Karyll A. Chavez · Krisha Mae Dador (BSIT 3-A) · Instructor: Hazel Jean Pesino  
**Roles:** `TODO: who did the database, API, React pages, hosting, docs`

**Stack:** React (Vite) + React Router · Node/Express REST API · PostgreSQL on Supabase · Vercel (two projects).

## Pages (from the sitemap)
| Role | Pages |
|---|---|
| Everyone | Login |
| Student | Dashboard · Equipment (availability) · Request Equipment (create) · My Request (list: search, filters, paging) → Request view → Edit request · Delete (confirm) · My Usage → Complete usage · Report Incident (form + my reports) |
| Staff only | Dashboard · Requests (approve / reject with reason) · Assignments (assign unit → check out → record return) · Equipment units + maintenance records (send to maintenance, mark available) · Incidents (investigate, resolve) · Reports |

Demo logins: student `2026-0001` / `student123` · staff `STF-001` (PCs, Projectors) or `STF-002` (AutoCAD, Welding) / `staff123`. Change these passwords before the final demo if the URL is public.

## Major table: `access_request` (full CRUD)
| Column | Type | Rule |
|---|---|---|
| request_id | SERIAL, PK | auto |
| student_id | INT, FK → student | set from the login token |
| category_id | INT, FK → equipment_category | required (dropdown) |
| purpose | VARCHAR(255) | required, max 255 |
| request_date | DATE | required, valid date (date needed) |
| requested_start / requested_end | TIME | required, end after start |
| request_status | VARCHAR(20) | Pending, Approved, Rejected, Completed |
| reviewed_by / reviewed_at | FK → staff / TIMESTAMP | set when staff review |
| remarks | VARCHAR(500) | required when rejecting |
| created_at, updated_at | TIMESTAMP | set by the API |

Lookups (read only): `equipment_category`, `staff`. The seed has 16 requests, 4 assignments, usage, condition, incident and maintenance records.

## API routes
All routes except `/api/login` need `Authorization: Bearer <token>`. Staff see only categories they manage (Rule 15).

| Method | Route | Who | Purpose | Success | Errors |
|---|---|---|---|---|---|
| POST | /api/login | all | Log in with ID + password | 200 | 400, 401 |
| GET | /api/requests | both | List (`?q=&status=&category_id=`), newest first | 200 | 401, 500 |
| GET | /api/requests/:id | both | One request + assignment, conditions, incidents | 200 | 404 |
| POST | /api/requests | student | Create (status Pending) | 201 | 400 |
| PUT | /api/requests/:id | student | Update own Pending request | 200 | 400, 404, 409 |
| DELETE | /api/requests/:id | student | Delete own Pending request | 204 | 404, 409 |
| POST | /api/requests/:id/review | staff | Approve or reject | 200 | 400, 404, 409 |
| GET | /api/categories | both | Dropdown + availability | 200 | 500 |
| GET | /api/staff | staff | Supervisor dropdown | 200 | 500 |
| GET | /api/assignments, /api/assignments/ready | both / staff | Assignments, approved requests without a unit | 200 | 500 |
| POST | /api/assignments | staff | Assign a unit (approved requests only; supervisor if restricted) | 201 | 400, 404, 409 |
| POST | /api/assignments/:id/checkout | staff | Before Use condition | 200 | 400, 409 |
| POST | /api/assignments/:id/complete | student | Complete usage | 200 | 400, 409 |
| POST | /api/assignments/:id/return | staff | After Use condition (Damaged → maintenance) | 200 | 400, 409 |
| GET / POST | /api/incidents | both / student | List, report | 200 / 201 | 400, 404 |
| PUT | /api/incidents/:id | staff | Investigate / Resolve | 200 | 400, 404 |
| GET | /api/units, /api/maintenance, /api/reports | staff | Units, maintenance records, summary | 200 | 500 |
| POST | /api/units/:id/maintenance, /api/units/:id/available | staff | Send to / return from maintenance | 201 / 200 | 400, 404, 409 |

Errors use `{ "error": "...", "errors": ["..."] }`. The spec's five CRUD routes are the `/api/requests` rows. The other write routes support the workflow pages in the sitemap.

## Run locally
1. Set up Supabase (below) and copy the pooler URI.
2. `cd server && cp .env.example .env` → fill `DATABASE_URL` and `SESSION_SECRET` → `npm install` → `npm run dev` (http://localhost:3000)
3. `cd client && cp .env.example .env` → `npm install` → `npm run dev` (http://localhost:5173)

## Environment variables
| Where | Name | Meaning |
|---|---|---|
| server/.env | DATABASE_URL | Supabase transaction pooler URI (secret) |
| server/.env | SESSION_SECRET | Long random text that signs login tokens (secret) |
| server/.env | CLIENT_URL | React site URL allowed by CORS |
| client/.env | VITE_API_URL | API base URL, no `/api`, no trailing slash |

## Hosting (Vercel + Supabase)
1. **Supabase:** New project (Singapore). Connect → Transaction pooler (port 6543) → copy the URI and put your password in it.
2. SQL Editor: run `database/supabase_schema.sql`, then `database/supabase_seed.sql` (it also resets the ID counters).
3. **Vercel (server):** import the repo, Root Directory `server`, add `DATABASE_URL` and `SESSION_SECRET`, deploy. Open `/api/categories`: you should see `Please log in to continue` (401). That means the API and login guard are running.
4. **Vercel (client):** same repo, Root Directory `client`, add `VITE_API_URL` = server URL, deploy.
5. Server project → add `CLIENT_URL` = client URL → redeploy. `client/vercel.json` keeps deep links such as `/requests/3` working after a refresh.
6. Log in on the live site and test every page. Check the Supabase dashboard the day before the defense; resume the project if it says Paused.

## Changes from the Database project
- MySQL → PostgreSQL: `AUTO_INCREMENT` → `SERIAL`, `ENUM` → `VARCHAR` + `CHECK`, `DATETIME` → `TIMESTAMP`, `TINYINT(1)` → `BOOLEAN`, engine/charset options removed.
- `updated_at ON UPDATE CURRENT_TIMESTAMP` is now `updated_at = NOW()` in the update routes.
- Added `staff.staff_number` and `password_hash` on `student` and `staff` so people can log in (scrypt hashes, never plain text).
- `equipment_assignment.assignment_status` gained `Awaiting return` (student finished, staff has not recorded the return yet).
- `incident_record.reported_by` (staff) is now optional and `reported_by_student_id` was added, because students report incidents in the app.
- Triggers/rules moved into Express: assignment only for approved requests (Rule 6), supervisor required for restricted equipment (Rule 12), staff scoped to their categories (Rules 13–15), Before/After Use condition records (Rule 8).

## Requirement map
FR1–FR3 `student/Requests`, `student/RequestDetail` · FR4–FR5 `student/RequestForm` · FR6 `ConfirmDialog` · FR7 `validate.js` shared by browser and server · FR8 `Load`, `Msg` and empty states · FR9–FR10 responsive CSS, labelled inputs, native `<dialog>`.  
SR1 `$1…` placeholders in `server/routes/*` · SR2 `.env` ignored · SR3 validators on every POST/PUT · SR4 no `dangerouslySetInnerHTML` · SR5 generic 500 message, `console.error` for details · SR6 `checkId()` before SQL · SR7 use a database password that is not a personal one.

## Screenshots
`TODO: list, form and mobile view (360 px)`
