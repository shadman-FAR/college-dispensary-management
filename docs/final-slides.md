# Final Demonstration: College Dispensary Management System

## Slide 1: Title
- Project name, [PLACEHOLDER: name, roll number, guide, college, date]

## Slide 2: Problem and Objectives (recap)
- Queues, no visibility of doctor availability, manual records, students informing teachers themselves
- Talking point: one sentence on each problem, then say what the system changes

## Slide 3: What Was Built
- Four logins: student, doctor, coordinator, admin
- Appointments, consultations, medical history, bed-rest notices
- Admin management of accounts, departments, settings

## Slide 4: Architecture and Database
- Browser -> Express API -> MongoDB; Compass is a viewer only
- Collections: users, coordinators, settings, slots, appointments, medicalrecords, notices
- [PLACEHOLDER: architecture diagram]

## Slide 5: Privacy and Security Design
- Passwords hashed (bcrypt); JWT sessions; account status checked on every request
- Role-based access enforced on the server
- Students read only their own history; doctors read only students who booked with them
- Notices carry name, ID, branch, reason category, days and start date only; the notice model has no diagnosis or notes field
- Admins cannot read medical records

## Slide 6: LIVE DEMO (see script below)

## Slide 7: Testing Summary
- Automated: [PLACEHOLDER: pass/fail counts from npm test]
- Manual: [PLACEHOLDER: pass/fail from docs\test-plan.md]
- Bugs found and fixed: [PLACEHOLDER: from docs\bug-log.md]

## Slide 8: Limitations
- Student project, sample data only
- No email/SMS, no password reset, no audit log, no two-factor login
- Review by security, privacy and institutional experts needed before real use

## Slide 9: Future Work
- Email or SMS delivery of notices, audit log, password reset, HTTPS deployment, consent and retention rules, accessibility review

## Slide 10: Conclusion and Questions
- [PLACEHOLDER: your own conclusion based on your results]

---
# Demo script (about 8 minutes). Run npm run seed first. Use two private windows.
1. Login page: show the wellness quote, try signup with ID abc123 (error on the page), then ID 2023bit120 (works).
2. Doctor (asha@college.test): My availability -> add slots for 3 days from now.
3. Student (2023bit018): Doctor availability -> request a slot with a short reason.
4. Doctor: Requests -> Approve.
5. Student: My appointments shows approved.
6. Doctor: To consult -> record consultation, bed rest Yes, 2 days, reason Illness.
7. Coordinator (joshi@college.test): notice appears with no diagnosis or notes -> Acknowledge.
8. Student: Medical history shows the record; Rest notices shows the notice.
9. Admin: show students, deactivate one, show that student can no longer log in; show Departments and note that admin sees no medical data.
10. Compass: show notices collection has no diagnosis field; show passwordHash starting with $2.
