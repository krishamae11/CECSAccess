
# CECSAccess: College Equipment Access and Service Management System

**Purpose:** Qualified CEC students request to use selected college equipment (PCs, projectors, AutoCAD workstations, welding machines) without an instructor present. Staff review requests, assign units, and record condition, usage, incidents, and maintenance.

**Live app:** `TODO: paste the client .vercel.app URL`  
**Live API:** `TODO: paste the server .vercel.app URL`  
**GitHub Repository:** `TODO: paste repository URL`

**Team:** Princess Karyll A. Chavez · Krisha Mae Dador (BSIT 3-A)  
**Instructor:** Hazel Jean Pesino  
**Roles:** `TODO: who did the database, API, React pages, hosting, docs`

**Stack:** React (Vite) + React Router · Node/Express REST API · PostgreSQL on Supabase · Vercel (two projects).

---

## 1. Pages and System Features

| Role | Pages |
|---|---|
| Everyone | Login |
| Student | Dashboard · Equipment (availability) · Request Equipment (create) · My Requests (list: search, filters, paging) → Request View → Edit Request · Delete (confirm) · My Usage → Complete Usage · Report Incident (form + my reports) |
| Staff Only | Dashboard · Requests (approve/reject with reason) · Assignments (assign unit → check out → record return) · Equipment Units + Maintenance Records (send to maintenance, mark available) · Incidents (investigate, resolve) · Reports |

### Demo Login Credentials

| Role | Username / ID | Password |
|---|---|---|
| Student | `2026-0001` | `student123` |
| Staff (PCs, Projectors) | `STF-001` | `staff123` |
| Staff (AutoCAD, Welding) | `STF-002` | `staff123` |

**Note:** Change demonstration passwords before the final public demonstration.

---

## 2. Database Design

### Major Table: `access_request` (Full CRUD)

| Column | Type | Rule |
|---|---|---|
| request_id | SERIAL, PK | Automatically generated |
| student_id | INT, FK → student | Set from the login token |
| category_id | INT, FK → equipment_category | Required (dropdown) |
| purpose | VARCHAR(255) | Required, maximum 255 characters |
| request_date | DATE | Required, valid date |
| requested_start | TIME | Required |
| requested_end | TIME | Required, must be later than requested_start |
| request_status | VARCHAR(20) | Pending, Approved, Rejected, Completed |
| reviewed_by | INT, FK → staff | Set when staff reviews the request |
| reviewed_at | TIMESTAMP | Date and time of staff review |
| remarks | VARCHAR(500) | Required when rejecting |
| created_at | TIMESTAMP | Set by the API |
| updated_at | TIMESTAMP | Set by the API |

### Supporting Tables

The system uses the following supporting tables:

- `student`
- `staff`
- `equipment_category`
- `equipment_unit`
- `equipment_assignment`
- `usage_record`
- `condition_record`
- `incident_record`
- `maintenance_record`
- `qualification`
- `student_qualification`

**Lookups (read only):** `equipment_category` and `staff`.

The seed data includes 16 equipment requests, 4 assignments, and supporting usage, condition, incident, and maintenance records.

### Database Files

| File | Description |
|---|---|
| `database/db_project.sql` | Original MySQL database export containing structure and data |
| `database/supabase_schema.sql` | Converted PostgreSQL database schema |
| `database/supabase_seed.sql` | Initial database records and ID counter resets |

---

## 3. API Documentation

All routes except `/api/login` require authentication using:

`Authorization: Bearer <token>`

Staff members can only access the equipment categories they manage (Rule 15).

### Main CRUD API: Access Requests

| Method | Route | Who | Purpose | Success | Errors |
|---|---|---|---|---|---|
| GET | `/api/requests` | Both | List requests (`?q=&status=&category_id=`), newest first | 200 | 401, 500 |
| GET | `/api/requests/:id` | Both | View one request with assignments, conditions, and incidents | 200 | 404 |
| POST | `/api/requests` | Student | Create a request (status: Pending) | 201 | 400 |
| PUT | `/api/requests/:id` | Student | Update own pending request | 200 | 400, 404, 409 |
| DELETE | `/api/requests/:id` | Student | Delete own pending request | 204 | 404, 409 |

### Additional API Routes

| Method | Route | Who | Purpose | Success | Errors |
|---|---|---|---|---|---|
| POST | `/api/login` | All | Log in using ID and password | 200 | 400, 401 |
| POST | `/api/requests/:id/review` | Staff | Approve or reject a request with reason | 200 | 400, 404, 409 |
| GET | `/api/categories` | Both | Retrieve equipment categories and availability | 200 | 500 |
| GET | `/api/staff` | Staff | Retrieve staff for supervisor dropdown | 200 | 500 |
| GET | `/api/assignments` | Both | Retrieve equipment assignments | 200 | 500 |
| GET | `/api/assignments/ready` | Staff | Retrieve approved requests without assigned units | 200 | 500 |
| POST | `/api/assignments` | Staff | Assign an equipment unit to an approved request | 201 | 400, 404, 409 |
| POST | `/api/assignments/:id/checkout` | Staff | Record Before Use equipment condition | 200 | 400, 409 |
| POST | `/api/assignments/:id/complete` | Student | Complete equipment usage | 200 | 400, 409 |
| POST | `/api/assignments/:id/return` | Staff | Record After Use condition; damaged equipment goes to maintenance | 200 | 400, 409 |
| GET | `/api/incidents` | Both | Retrieve incident reports | 200 | 400, 404 |
| POST | `/api/incidents` | Student | Submit an incident report | 201 | 400, 404 |
| PUT | `/api/incidents/:id` | Staff | Investigate or resolve an incident | 200 | 400, 404 |
| GET | `/api/units` | Staff | Retrieve equipment units | 200 | 500 |
| GET | `/api/maintenance` | Staff | Retrieve maintenance records | 200 | 500 |
| GET | `/api/reports` | Staff | Retrieve system reports and summaries | 200 | 500 |
| POST | `/api/units/:id/maintenance` | Staff | Send an equipment unit for maintenance | 201 | 400, 404, 409 |
| POST | `/api/units/:id/available` | Staff | Mark equipment as available again | 200 | 400, 404, 409 |

**Error Response Format:**

```json
{
  "error": "Please fix the highlighted fields",
  "errors": [
    "Purpose is required",
    "Requested end time must be later than start time"
  ]
}
```

The five main CRUD routes are the `/api/requests` endpoints. The additional write routes support the other system workflows.

---

## 4. Running the Application Locally

### Prerequisites

- Node.js and npm
- Git
- Supabase account
- GitHub repository access

### Step 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd CECSAccess
```

### Step 2. Configure the Backend

Navigate to the server folder:

```bash
cd server
```

Install dependencies:

```bash
npm install
```

Create a `.env` file based on `.env.example` and configure the following:

```env
DATABASE_URL=your_supabase_connection_string
SESSION_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
PORT=3000
```

Start the backend:

```bash
npm run dev
```

The backend will run at:

`http://localhost:3000`

### Step 3. Configure the Frontend

Open another terminal and navigate to the client folder:

```bash
cd client
```

Install dependencies:

```bash
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

The frontend will run at:

`http://localhost:5173`

### Step 4. Open the Application

Open the frontend URL in your browser:

`http://localhost:5173`

Make sure the backend is running and successfully connected to the Supabase database.

---

## 5. Environment Variables

The application uses environment variables to protect database credentials and configure communication between the frontend and backend.

| Where | Name | Meaning |
|---|---|---|
| `server/.env` | `DATABASE_URL` | Supabase PostgreSQL transaction pooler URI (secret) |
| `server/.env` | `SESSION_SECRET` | Secret key used to sign authentication tokens |
| `server/.env` | `CLIENT_URL` | React frontend URL allowed by CORS |
| `server/.env` | `PORT` | Local Express server port |
| `client/.env` | `VITE_API_URL` | API base URL, without `/api` or trailing slash |

**Security Reminder:** Actual `.env` files must be excluded from GitHub through `.gitignore`. Only `.env.example` files containing placeholder values should be committed.

---

## 6. Hosting and Deployment (Vercel + Supabase)

CECSAccess uses Supabase for its PostgreSQL database and Vercel for hosting the React frontend and Express backend.

The project uses two separate Vercel projects connected to the same GitHub repository.

### A. Supabase Database Setup

1. Create a new Supabase project.
2. Select a region near the Philippines, such as Singapore.
3. Open the Connect option and select Transaction Pooler (port 6543).
4. Copy the PostgreSQL connection string.
5. Open the SQL Editor.
6. Execute `database/supabase_schema.sql`.
7. Execute `database/supabase_seed.sql` to insert the initial records and reset ID counters.

### B. Vercel Backend Deployment

1. Import the GitHub repository into Vercel.
2. Set the Root Directory to `server`.
3. Add the following environment variables:
   - `DATABASE_URL`
   - `SESSION_SECRET`
   - `CLIENT_URL`
4. Deploy the backend.
5. Test the API using its deployed URL.

**Live API:** `TODO: paste the server .vercel.app URL`

### C. Vercel Frontend Deployment

1. Import the same GitHub repository into Vercel as a separate project.
2. Set the Root Directory to `client`.
3. Add the environment variable:

   `VITE_API_URL = your deployed server URL`

4. Deploy the frontend.
5. Copy the deployed frontend URL.
6. Return to the backend Vercel project.
7. Set `CLIENT_URL` to the deployed frontend URL.
8. Redeploy the backend.

**Live App:** `TODO: paste the client .vercel.app URL`

The `client/vercel.json` configuration supports React Router deep links, allowing pages such as `/requests/3` to work after refreshing the browser.

After deployment, test the login, request management, assignments, incident reporting, and other system features using the live application.

**Important:** Check the Supabase dashboard before the defense to make sure the database project is active. Resume it if it has been paused.

---

## 7. Changes from the Database Project

The original database was developed using MySQL. Some modifications were necessary to convert it to PostgreSQL and integrate it with the web application.

- MySQL `AUTO_INCREMENT` was changed to PostgreSQL `SERIAL`.
- MySQL `ENUM` values were converted to `VARCHAR` with `CHECK` constraints.
- `DATETIME` was changed to `TIMESTAMP`.
- `TINYINT(1)` was changed to `BOOLEAN`.
- MySQL engine and character set options were removed.
- `updated_at ON UPDATE CURRENT_TIMESTAMP` was replaced with `updated_at = NOW()` in the update routes.
- Added `staff.staff_number` and `password_hash` to student and staff records to support application login. Passwords are stored as scrypt hashes, not plain text.
- `equipment_assignment.assignment_status` gained `Awaiting return` to distinguish student completion from the staff-recorded return.
- `incident_record.reported_by` (staff) became optional, and `reported_by_student_id` was added to allow students to report incidents.
- Database triggers and business rules were moved into Express routes.

Additional business rules implemented in the backend include:

- Equipment assignments are only allowed for approved requests (Rule 6).
- A supervisor is required for restricted equipment (Rule 12).
- Staff members can only manage their assigned categories (Rules 13–15).
- Equipment condition records are created before and after use (Rule 8).

These changes were made to support the requirements of the web application while preserving the purpose and relationships of the original database.

---

## 8. Functional and Security Requirement Mapping

### Functional Requirements

| ID | Requirement | Implementation |
|---|---|---|
| FR1 | Read (List) | `student/Requests` retrieves equipment requests from the API. |
| FR2 | Search / Filter | Requests page supports searching and filtering by status and category. |
| FR3 | Read (Detail) | `student/RequestDetail` displays the selected request and related information. |
| FR4 | Create | `student/RequestForm` allows students to submit new requests. |
| FR5 | Update | `student/RequestForm` supports editing existing pending requests. |
| FR6 | Delete | `ConfirmDialog` provides confirmation before deleting requests. |
| FR7 | Validation | `validate.js` contains validation rules shared by the frontend and backend. |
| FR8 | Feedback States | Loading indicators, `Msg`, success messages, and empty states. |
| FR9 | Responsive Layout | Responsive CSS supports mobile and desktop screen sizes. |
| FR10 | Accessibility | Labelled inputs, readable contrast, keyboard navigation, and native HTML elements. |

### Security Requirements

| ID | Requirement | Implementation |
|---|---|---|
| SR1 | Parameterized SQL Queries | `$1`, `$2`, and subsequent placeholders in `server/routes/*`. |
| SR2 | Environment Variables | `.env` files are excluded from GitHub through `.gitignore`. |
| SR3 | Server-Side Validation | Validators run on every POST and PUT operation. |
| SR4 | Safe Data Rendering | No `dangerouslySetInnerHTML` with user-provided data. |
| SR5 | Error Handling | Generic error messages for users; detailed errors are recorded using `console.error`. |
| SR6 | ID Validation | `checkId()` validates IDs before database queries. |
| SR7 | Database Security | Database credentials are private and not exposed in the frontend or public repository. |

---

## 9. Screenshots

The following screenshots demonstrate the main interfaces and responsive layout of CECSAccess.

### A. Request List / Dashboard
<img width="1917" height="960" alt="Screenshot 2026-12-15 042228" src="https://github.com/user-attachments/assets/2da5fab4-2260-436b-a2ea-841b12304fe9" />

### B. Add / Edit Request Form
<img width="1917" height="977" alt="Screenshot 2026-12-15 042200" src="https://github.com/user-attachments/assets/1cf5a711-2cda-441f-b961-dec45cf2ae3f" />

### C. Mobile Responsive View (360px)
<img width="432" height="960" alt="91e0bde4-23da-49da-a718-ea7d6160e5a9" src="https://github.com/user-attachments/assets/79470e7f-ca57-4a27-b03f-eb9770b1e06c" />


---

## 10. Project Information

**Project Name:** CECSAccess – College Equipment Access and Service Management System

**Course:** Web Systems and Technologies

**Section:** BSIT 3-A

**Academic Year:** 2026–2027, First Semester

**Institution:** Partido State University

**Instructor:** Hazel Jean Pesino

**Team Members:**
- Princess Karyll A. Chavez
- Krisha Mae Dador

**Live Application:** `TODO: paste client URL`

**Live API:** `TODO: paste server URL`

**GitHub Repository:** `TODO: paste repository URL`

---

*CECSAccess is developed as a final project for Web Systems and Technologies, demonstrating the integration of database management, React frontend development, Express REST API development, application security, and cloud deployment.*
