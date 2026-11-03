# Proposal Presentation: College Dispensary Management System

## Slide 1: Title
- College Dispensary Management System
- [PLACEHOLDER: your name, roll number, guide, college, date]

## Slide 2: Problem Statement
- Students queue at the dispensary without knowing doctor availability
- Appointments and medical history are handled manually
- After a doctor advises rest, students must inform teachers themselves
- [PLACEHOLDER: one real example from your college]

## Slide 3: Objectives
- Online appointment booking with doctor availability
- Digital consultation notes and medical history
- Automatic bed-rest notice to the branch coordinator
- Admin management of users, departments, and settings

## Slide 4: Users and Roles
- Student: sign up (college ID format), book, track, view own history
- Doctor: set slots, approve or reject, record notes, send bed-rest notices
- Admin: manage users, coordinators, system settings

## Slide 5: Key Features (MVP)
- ID-validated sign-up, secure login
- Slots, requests, approvals
- Medical history, bed-rest notice
- Role-based dashboards

## Slide 6: Technology Stack
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js and Express
- Database: MongoDB (Compass used as viewer)
- Security: bcrypt hashing, JWT, validation

## Slide 7: System Design
- Browser to Express API to MongoDB
- Collections: users, coordinators, slots, appointments, medical records, notices, settings
- [PLACEHOLDER: add architecture diagram]

## Slide 8: Privacy and Security Approach
- Passwords hashed, never stored as plain text
- Role-based access: students see only their own records
- Notices contain only name, ID, branch, rest days, and a reason category
- Student project: expert review is needed before real health data is used

## Slide 9: 10-Day Plan
- Days 1-2: setup, database. Days 3-4: authentication and UI
- Days 5-8: admin, doctor, student, notices
- Days 9-10: testing, report, final demo

## Slide 10: Expected Outcome and Limitations
- Working prototype with three role dashboards
- Not production-ready; no real health data
- [PLACEHOLDER: results will be added after testing]
