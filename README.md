# College Dispensary Management System

Student project: HTML/CSS/JavaScript frontend, Node.js + Express backend, MongoDB (Mongoose).
NOT a production health system. Use sample data only.

## Roles
- Student: sign up with a college ID (example 2023bit018), view doctor availability, request and track appointments, view own history and rest notices.
- Doctor: set availability, approve or reject requests, record consultations, send bed-rest notices.
- Coordinator: sees bed-rest notices for their own branch only.
- Admin: manages students, doctors, departments/coordinators and settings. Cannot see medical records.

## Setup (Windows PowerShell)
1. Install Node.js and MongoDB Community Server. MongoDB Compass is only a viewer for the server.
2. Start the server: Get-Service MongoDB  (if stopped: net start MongoDB, as administrator)
3. In the project folder:
   - npm install
   - Copy-Item .env.example .env, then set a long random JWT_SECRET
   - npm run seed
   - npm run dev
4. Open http://localhost:3000

## Test accounts (sample data, password Test@1234)
- admin@college.test
- asha@college.test, ravi@college.test (doctors)
- 2023bit018, 2023bcs007, 2022bme021, 2024bee033 (students)
- joshi@college.test, rao@college.test (coordinators for BIT and BCS)

## Tests
npm test   (unit, API and integration tests; the integration test uses a separate database ending in _test)

## Limitations
No email or SMS, no password reset, no audit log, no two-factor login, tokens kept in the browser tab.
Expert security, privacy and institutional review is required before any real student health data is used.
