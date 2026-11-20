const nodemailer = require('nodemailer');

let transporter = null;

function configured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

// Plain text only. Never throws: a mail failure must not break the notice.
async function sendMail(to, subject, text) {
  if (!configured()) return { sent: false, reason: 'Email is not configured' };
  try {
    await getTransporter().sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
    return { sent: true };
  } catch (err) {
    console.error('Mail failed:', err.message);
    return { sent: false, reason: err.message };
  }
}

module.exports = { sendMail, configured };
