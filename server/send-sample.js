require('dotenv').config();
const nodemailer = require('nodemailer');

// Debug: print environment values used for mail transport
console.log('DEBUG ENV ->', {
  MAIL_MODE: process.env.MAIL_MODE,
  GMAIL_USER: process.env.GMAIL_USER,
  HAS_REFRESH_TOKEN: !!process.env.GMAIL_REFRESH_TOKEN,
  GMAIL_CLIENT_ID: !!process.env.GMAIL_CLIENT_ID,
});

async function createTransporter() {
  if (process.env.MAIL_MODE === 'gmail_oauth2') {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: process.env.GMAIL_USER,
        clientId: process.env.GMAIL_CLIENT_ID,
        clientSecret: process.env.GMAIL_CLIENT_SECRET,
        refreshToken: process.env.GMAIL_REFRESH_TOKEN,
      },
    });
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

(async () => {
  try {
    const transporter = await createTransporter();
    const info = await transporter.sendMail({
      from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL || process.env.GMAIL_USER}>`,
      to: 'skshivam975@gmail.com',
      subject: 'Smart Parking - Test Email',
      text: 'This is a test email from Smart Parking.',
    });
    console.log('Sent:', info.messageId || info.response);
  } catch (err) {
    console.error('Send failed:', err.message || err);
    process.exitCode = 1;
  }
})();
