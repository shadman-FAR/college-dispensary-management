require('dotenv').config();
const { sendMail } = require('../src/utils/mailer');
const to = process.argv[2];
if (!to) { console.log('Usage: npm run test-mail -- you@example.com'); process.exit(1); }
sendMail(to, 'Dispensary test email', 'If you can read this, email sending works.').then((r) => console.log(r));
