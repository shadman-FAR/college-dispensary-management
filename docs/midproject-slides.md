# Mid-Project Presentation: College Dispensary Management System

## Slide 1: Title
- College Dispensary Management System: progress review
- [PLACEHOLDER: name, roll number, guide, date]

## Slide 2: Recap of Objectives
- Online appointments, medical history, bed-rest notice to branch coordinator
- Three roles: student, doctor, administrator
- Talking point: one sentence per objective, then move on

## Slide 3: Progress Summary (Days 1-5)
- Done: server and database, schemas and seed data, authentication, login/signup page, admin dashboard
- In progress / remaining: doctor dashboard, student dashboard, consultation notes, bed-rest notices
- [PLACEHOLDER: percentage complete, your own estimate]

## Slide 4: Architecture
- Browser (HTML, CSS, JavaScript) -> Express API -> MongoDB
- Compass is a viewer for the database, not the server
- [PLACEHOLDER: architecture diagram]

## Slide 5: Database Design
- Collections: users, coordinators, settings, slots, appointments, medicalrecords, notices
- Notice collection has no diagnosis or notes field by design
- [PLACEHOLDER: Compass screenshot of collections]

## Slide 6: Security Implemented So Far
- Passwords hashed with bcrypt, never stored as plain text
- Login tokens (JWT) with expiry; account status re-checked on every request
- Role-based access control on the server (student, doctor, admin)
- Server-side validation of student ID, passwords, and all admin input
- Rate limiting on login and signup, security headers (Helmet), generic login errors
- Admin dashboard cannot read medical records

## Slide 7: Screens Built
- [PLACEHOLDER: screenshot of login page with wellness quote]
- [PLACEHOLDER: screenshot of signup validation errors]
- [PLACEHOLDER: screenshot of admin overview and coordinator list]

## Slide 8: Testing So Far
- Automated tests: [PLACEHOLDER: number passing, from npm test]
- Manual API tests (login, signup, role checks, admin actions): [PLACEHOLDER: pass/fail count from your run]
- Bugs found and fixed: [PLACEHOLDER: your own list]

## Slide 9: Challenges
- Windows PowerShell differs from Linux shell commands
- Newer Mongoose version changed how middleware hooks work
- [PLACEHOLDER: other challenges you met]

## Slide 10: Remaining Plan (Days 6-10)
- Days 6-7: doctor slots and approvals; student booking and tracking
- Day 8: consultation notes, medical history, bed-rest notices
- Day 9: full testing and bug fixing
- Day 10: polish, final demo, report

## Slide 11: Risks and Limitations
- Student project: not production-ready, no real health data
- Expert security, privacy, and institutional review needed before real use
- [PLACEHOLDER: risks to your schedule]
