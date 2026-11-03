# Troubleshooting Guide

## Setup
| Problem | Cause | Fix |
|---|---|---|
| '&&' or 'mkdir -p' errors in PowerShell | Linux syntax | Use the PowerShell commands from this project |
| elseif / else not recognized when pasting | Pasted line by line | Keep else on the same line as the closing brace |
| Files created in the wrong folder | Command run outside the project | Get-Location must end in \dispensary |
| 'node' is not recognized | Node missing or terminal not restarted | Reinstall Node, open a new terminal |

## Database
| Problem | Cause | Fix |
|---|---|---|
| ECONNREFUSED 127.0.0.1:27017 | MongoDB not running | Get-Service MongoDB, then net start MongoDB as administrator |
| Compass connects but app does not | Different host or port | MONGO_URI must be mongodb://127.0.0.1:27017/college_dispensary |
| Database not visible in Compass | Nothing written yet, or no refresh | npm run seed, then refresh Compass |
| E11000 duplicate key | A unique value already exists | npm run seed to reset, or use another ID or email |
| next is not a function | Old hook style with Mongoose 9 | Write hooks without the next parameter |
| MONGO_URI is missing | .env missing or misnamed | .env must be in the project root |

## Application
| Problem | Cause | Fix |
|---|---|---|
| EADDRINUSE | Port 3000 busy | Change PORT in .env or close the other server |
| app crashed (nodemon) | Syntax error or missing file | Read the first error line, fix it, type rs |
| .env changes ignored | nodemon does not watch .env | Type rs in the server window |
| secretOrPrivateKey must have a value | JWT_SECRET missing | Check .env, type rs |
| Page unstyled or buttons dead | Cache or Content Security Policy | Ctrl+F5, check the browser console |
| Pages say Login required after re-seeding | Old token | Log out and log in again |
| Too many attempts | Login rate limit | Wait 15 minutes or restart the server |
| Signup: branch not registered | No active coordinator for the branch | Admin adds one under Departments |
| Notice failed: no active coordinator | Branch coordinator missing or inactive | Admin adds or activates one |
| Coordinator cannot log in | No coordinator login | npm run coord-login -- bit YourPassword1 |
| Students see no slots | Slots not open, past, or beyond 14 days | Doctor adds new availability |

## Tests
| Problem | Cause | Fix |
|---|---|---|
| Integration test cannot connect | MongoDB not running | Start MongoDB, rerun npm test |
| Refusing to run: test database name | TEST_MONGO_URI does not end in _test | Remove the variable or rename the database |
| npm test hangs | Open handle | Ctrl+C and send me the output |
