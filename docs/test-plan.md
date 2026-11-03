# Test Plan: College Dispensary Management System

Environment: [PLACEHOLDER: Windows version, Node version, MongoDB version, browser]
Tester: [PLACEHOLDER: your name]   Date: [PLACEHOLDER]

Pass means the actual result matches the expected result exactly. Anything else is Fail and goes into docs\bug-log.md.

## A. Automated tests (run: npm test)

| ID | Area | What it checks | Expected | Result |
|---|---|---|---|---|
| A1 | Student ID | Valid and invalid formats, case, spaces, non-strings, year range | All pass | [PLACEHOLDER] |
| A2 | API security | 401 without or with forged tokens on every protected route | All pass | [PLACEHOLDER] |
| A3 | Injection | Object instead of string in login is rejected (400) | Pass | [PLACEHOLDER] |
| A4 | Dates | Date and time validation helpers | All pass | [PLACEHOLDER] |
| A5 | Integration | Signup, atomic booking, approval, history privacy, consultation, notice, coordinator scoping, role walls | All pass | [PLACEHOLDER] |
| A6 | Total | Summary line of npm test | fail 0 | [PLACEHOLDER: pass/fail counts] |

## B. Manual tests

| ID | Role | Steps | Expected | Result |
|---|---|---|---|---|
| B1 | Any | Open the login page | Quote visible, changes after about 9 s | [PLACEHOLDER] |
| B2 | Student | Sign up with empty fields | Field errors, no server request | [PLACEHOLDER] |
| B3 | Student | Sign up with ID abc123 | Rejected on the page and on the server | [PLACEHOLDER] |
| B4 | Student | Sign up with a branch that has no coordinator | Branch not registered message | [PLACEHOLDER] |
| B5 | Student | Valid sign up | Student dashboard opens | [PLACEHOLDER] |
| B6 | Student | Wrong password | Invalid credentials | [PLACEHOLDER] |
| B7 | Student | Open /doctor.html while logged in | Sent back to login | [PLACEHOLDER] |
| B8 | Student | Request a slot | Appears as pending | [PLACEHOLDER] |
| B9 | Student | Request a 4th pending slot | Refused with a clear message | [PLACEHOLDER] |
| B10 | Student | Cancel a pending request | Cancelled, slot reopens | [PLACEHOLDER] |
| B11 | Student | Reason: <script>alert(1)</script> | Shown as text, no popup | [PLACEHOLDER] |
| B12 | Student | Open Medical history | Only own records | [PLACEHOLDER] |
| B13 | Doctor | Add availability, then the same window again | First creates slots, second refused | [PLACEHOLDER] |
| B14 | Doctor | Approve a request | Student sees approved | [PLACEHOLDER] |
| B15 | Doctor | Reject with a message | Student sees rejected and the message | [PLACEHOLDER] |
| B16 | Doctor | Consultation with bed rest of 0 days | Error, nothing saved | [PLACEHOLDER] |
| B17 | Doctor | Consultation with bed rest of 2 days | Record saved and notice sent | [PLACEHOLDER] |
| B18 | Coordinator | Open own page | Only own-branch notices, no diagnosis or notes | [PLACEHOLDER] |
| B19 | Coordinator | Acknowledge a notice | Status changes, doctor sees it | [PLACEHOLDER] |
| B20 | Admin | Edit a student's name | Table updates | [PLACEHOLDER] |
| B21 | Admin | Deactivate a student, then try to log in as them | Login refused, old session refused | [PLACEHOLDER] |
| B22 | Admin | Add a doctor with a weak password | Refused | [PLACEHOLDER] |
| B23 | Admin | Add a coordinator for a new branch, then sign up a student of that branch | Signup works | [PLACEHOLDER] |
| B24 | Admin | Look through every tab | No medical records or notices | [PLACEHOLDER] |
| B25 | Any | Log out, press Back | Dashboard data not shown | [PLACEHOLDER] |
| B26 | Any | Stop MongoDB, then use the site | Friendly error, no crash dump in the browser | [PLACEHOLDER] |
| B27 | Any | Resize to phone width | Layout stacks, tables scroll | [PLACEHOLDER] |

## C. Security checks

| ID | Check | Expected | Result |
|---|---|---|---|
| C1 | git ls-files .env | Prints nothing | [PLACEHOLDER] |
| C2 | passwordHash in Compass | Starts with $2 | [PLACEHOLDER] |
| C3 | Notices collection | No diagnosis or notes field | [PLACEHOLDER] |
| C4 | npm audit --omit=dev | [PLACEHOLDER: record the actual output] | [PLACEHOLDER] |
| C5 | JWT_SECRET in .env | Long random value, not change_me | [PLACEHOLDER] |

## D. Known limitations to state in the report

- Student project, tested only with sample data. Not a production health system.
- No email or SMS delivery. Coordinators read notices on their own page.
- Tokens are kept in the browser tab. No password reset, no two-factor login.
- No audit log of who viewed which record.
- Date and time use the server computer's clock and local time zone.
- Expert security, privacy and institutional review is required before any real student health information is used.
