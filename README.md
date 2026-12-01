# College Dispensary Management System

Student project: HTML/CSS/JavaScript, Node.js + Express, MongoDB (Mongoose).
NOT a production health system. Use sample data only.

## Roles
- Student: signs up with college ID (e.g. 2023bit018) and email, chooses a doctor and date, books a 10-minute slot (confirmed instantly), sees own history and rest notices.
- Doctor: sees booked visits (Not diagnosed / Diagnosed), records consultations, sends bed-rest notices, requests leave.
- Coordinator: sees bed-rest notices for own branch only.
- Admin: manages accounts, departments, coordinators, settings and approves doctor leave. Cannot see medical records.

## Setup (Windows PowerShell)
1. Install Node.js and MongoDB Community Server (Compass is only a viewer).
2. Get-Service MongoDB  (if stopped: net start MongoDB, as administrator)
3. npm install
4. Copy-Item .env.example .env, then set JWT_SECRET (and SMTP_* if you want email)
5. npm run seed
6. npm run dev   then open http://localhost:3000

## Sample accounts (password Test@1234)
admin@college.test, asha@college.test, ravi@college.test,
students 2023bit018, 2023bcs100, 2023bme001,
coordinators: shadmanfarooqui64@gmail.com (IT), namita@college.test, jeet@college.test, anwar@college.test

## Tests
npm test

## Limitations
No password reset, audit log or two-factor login. Expert security, privacy and institutional review is required before any real student health data is used.
