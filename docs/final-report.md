# Final Project Report: College Dispensary Management System
[PLACEHOLDER: name, roll number, guide, college, date]

## Abstract
[PLACEHOLDER: 150 words. Problem, approach, what was built, what testing showed. Write the testing sentence only after you have your own results.]

## 1. Introduction
1.1 Background and problem statement
1.2 Objectives
1.3 Scope and what is out of scope (student prototype, sample data)

## 2. Requirements
2.1 Users and roles (student, doctor, coordinator, admin)
2.2 Functional requirements (essential vs optional)
2.3 Non-functional requirements (security, privacy, usability)
2.4 Assumptions (student ID format 2023bit018 = year + branch + roll, configurable in .env)

## 3. System Design
3.1 Architecture (browser, Express API, MongoDB)
3.2 Database schema (users, coordinators, settings, slots, appointments, medicalrecords, notices) [PLACEHOLDER: diagram]
3.3 Slot and appointment lifecycle (open, held, booked; pending, approved, rejected, completed, cancelled)
3.4 Privacy design: minimal notice content, access rules per role
3.5 Security design: bcrypt, JWT, validation, rate limiting, security headers, environment variables

## 4. Implementation
4.1 Technology stack and tools (Node.js, Express, Mongoose, MongoDB Compass as viewer)
4.2 Project structure
4.3 Key modules: authentication, admin, doctor, student, care (consultation and notices)
4.4 Frontend: pages, theme, safe rendering of text
4.5 Development timeline by day (Days 1 to 10)

## 5. Testing
5.1 Test strategy (unit, API, integration on a separate database, manual)
5.2 Test plan summary (see docs\test-plan.md)
5.3 Results: [PLACEHOLDER: counts and tables from your own runs]
5.4 Bugs found and fixed: [PLACEHOLDER: from docs\bug-log.md]

## 6. Results and Discussion
[PLACEHOLDER: what worked, what did not, screenshots. Describe only what you observed.]

## 7. Privacy, Ethics and Limitations
- Sample data only; no real health information used
- No email/SMS, password reset, audit log or two-factor login
- Doctors can view history of students who booked with them: a policy choice needing institutional review
- Server clock used for dates
- Expert security, privacy and institutional review is required before any real use

## 8. Future Work
Email/SMS notices, audit log, password reset, HTTPS deployment, consent and data retention, accessibility testing, user study.

## 9. Conclusion
[PLACEHOLDER: your own conclusion]

## References
[PLACEHOLDER: official docs you used (Node.js, Express, MongoDB, Mongoose, OWASP) with access dates]

## Appendices
A. Test plan and bug log  B. Troubleshooting guide  C. Screenshots [PLACEHOLDER]
