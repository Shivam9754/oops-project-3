Gmail OAuth2 Setup & Sample Mail Sending (for Smart Parking)

This document explains how to configure Gmail OAuth2 so the `server/server.js` can send booking confirmation emails securely. It includes step-by-step setup in Google Cloud, how to obtain a refresh token, and sample Node.js code (Nodemailer + googleapis) to send an email and attach generated receipts.

Important notes before you start

- Do NOT store client secrets, refresh tokens, or passwords in the client-side code. Keep them in the server `.env` (or a secure vault).
- For production email delivery, consider transactional email providers (SendGrid, Mailgun, Postmark) which are easier to manage at scale. Gmail OAuth2 is suitable for low-volume sending from a single Gmail account.
- Google limits and policies: you may need to publish the OAuth consent screen and request verification if using sensitive scopes in production.

Overview of steps

1. Create a Google Cloud project and enable the Gmail API.
2. Configure OAuth consent screen (internal or external as appropriate).
3. Create an OAuth 2.0 Client ID (Web application) and add authorized redirect URIs.
4. Obtain an authorization code and exchange it for an access token + refresh token (use OAuth2 Playground or a small Node script).
5. Store `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_USER` in your server `.env` and use Nodemailer with type `OAuth2` to send mail.

Detailed Instructions

A. Create Google Cloud project and enable Gmail API

1. Visit https://console.cloud.google.com and create a new project (or use an existing one).
2. In the console, go to "APIs & Services" > "Library", search for "Gmail API" and enable it for your project.

B. Configure OAuth consent screen

1. In "APIs & Services" > "OAuth consent screen" choose External (or Internal if your G Suite organization allows).
2. Fill app name, support email, developer contact email. Add scopes: at minimum add `https://mail.google.com/` or the mailbox-scope you need.
3. Save and (for external apps) submit for verification if you will use the app outside your Google Workspace and request sensitive scopes.

C. Create OAuth 2.0 Client ID

1. Go to "APIs & Services" > "Credentials" → Create Credentials → OAuth client ID.
2. Select "Web application". Give it a name (e.g., SmartParkingMailerClient).
3. For authorized redirect URIs, add `https://developers.google.com/oauthplayground` (if you will use OAuth2 Playground) or `http://localhost:3000/oauth2callback` if you plan to implement your own redirect route.
4. Save and copy the Client ID and Client Secret.

D. Obtain a Refresh Token (two common ways)

Option 1 — OAuth 2.0 Playground (quick & manual)

1. Open: https://developers.google.com/oauthplayground
2. Click the gear icon (top-right) and check "Use your own OAuth credentials". Paste your Client ID and Client Secret.
3. In the list of APIs find Gmail APIs and select the scope `https://mail.google.com/` (or `https://www.googleapis.com/auth/gmail.send` for sending only).
4. Click "Authorize APIs" and allow consent (sign in with the Gmail account you will send from).
5. Click "Exchange authorization code for tokens". Copy the `refresh_token` value.
6. Add these values to your server `.env`:

GMAIL_CLIENT_ID=your-client-id
GMAIL_CLIENT_SECRET=your-client-secret
GMAIL_REFRESH_TOKEN=the-refresh-token-you-copied
GMAIL_USER=youremail@gmail.com

Important: in the OAuth URL you must ensure the authorization request includes `access_type=offline` and `prompt=consent` so Google provides a refresh token. OAuth2 Playground does this automatically when using "Use your own OAuth credentials".

Option 2 — Node script using googleapis (programmatic)

- Install: `npm install googleapis`.
- Sample script to generate an auth URL, visit it, then exchange code for tokens:

```js
// oauth-get-token.js
const { google } = require("googleapis");
const readline = require("readline");

const CLIENT_ID = process.env.GMAIL_CLIENT_ID;
const CLIENT_SECRET = process.env.GMAIL_CLIENT_SECRET;
const REDIRECT_URI = "urn:ietf:wg:oauth:2.0:oob"; // or use your redirect like http://localhost:3000/oauth2callback

const oAuth2Client = new google.auth.OAuth2(
  CLIENT_ID,
  CLIENT_SECRET,
  REDIRECT_URI
);

const SCOPES = ["https://mail.google.com/"];

const url = oAuth2Client.generateAuthUrl({
  access_type: "offline",
  prompt: "consent",
  scope: SCOPES,
});

console.log("Visit this URL to authorize the app:");
console.log(url);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});
rl.question("Enter the authorization code here: ", async (code) => {
  try {
    const r = await oAuth2Client.getToken(code);
    console.log("Tokens:", r.tokens);
    console.log(
      "Copy the refresh_token value to your .env file as GMAIL_REFRESH_TOKEN"
    );
  } catch (err) {
    console.error("Error getting token", err);
  }
  rl.close();
});
```

Run this script locally after setting `GMAIL_CLIENT_ID` and `GMAIL_CLIENT_SECRET` in your environment, visit the printed URL, complete consent, and paste back the code when prompted. The output will include `refresh_token`.

E. Configure server `.env`
Copy `server/.env.example` to `server/.env` and set the Gmail values:

```
MAIL_MODE=gmail_oauth2
GMAIL_CLIENT_ID=...
GMAIL_CLIENT_SECRET=...
GMAIL_REFRESH_TOKEN=...
GMAIL_USER=youremail@gmail.com
FROM_NAME=Smart Parking
FROM_EMAIL=no-reply@yourdomain.com
PORT=3000
```

F. Sample Nodemailer + OAuth2 send code

- Install dependencies: `npm install nodemailer googleapis` (if not already installed).

Example (send with Nodemailer using OAuth2):

```js
// send-sample.js
require("dotenv").config();
const nodemailer = require("nodemailer");

async function createTransporter() {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      type: "OAuth2",
      user: process.env.GMAIL_USER,
      clientId: process.env.GMAIL_CLIENT_ID,
      clientSecret: process.env.GMAIL_CLIENT_SECRET,
      refreshToken: process.env.GMAIL_REFRESH_TOKEN,
    },
  });
  return transporter;
}

async function sendTest() {
  const transporter = await createTransporter();
  const info = await transporter.sendMail({
    from: `${process.env.FROM_NAME} <${
      process.env.FROM_EMAIL || process.env.GMAIL_USER
    }>`,
    to: "recipient@example.com",
    subject: "Test Email from Smart Parking",
    text: "Hello — this is a test message from the Smart Parking app.",
    html: "<p>Hello — this is a <b>test</b> message from the Smart Parking app.</p>",
    // attachments: [{ filename: 'receipt.pdf', path: './path/to/receipt.pdf' }]
  });
  console.log("Sent:", info.messageId, info.response);
}

sendTest().catch((err) => {
  console.error("Send failed", err);
});
```

Notes about attachments (PDF receipts)

- If you generate a PDF client-side and want to email it from the server, you need to upload that file to the server (e.g., POST the binary or base64) or regenerate the PDF server-side. The Nodemailer `attachments` option accepts `path`, `content` (Buffer), or `contentBase64`.
- Example using base64 content:

````js
attachments: [{
  filename: 'receipt.pdf',
  content: Buffer.from(base64string, 'base64'),
}]```

Troubleshooting & gotchas
- No refresh token returned: ensure `access_type=offline` and `prompt=consent` are included in the auth URL. If you have already authorized the app previously, Google may not return a refresh token again unless `prompt=consent` is used.
- "invalid_grant" / Consent errors: make sure the OAuth consent screen is configured and (for external apps) published or the test user is added.
- Redirect URI mismatch: the redirect URI used when generating an auth code must exactly match the redirect URI configured in the OAuth client settings.
- Using a Google Workspace account: you may prefer to use a service account and domain-wide delegation, but that requires admin consent and configuration — not covered here.
- Rate limits and sending quotas: Gmail accounts have daily sending limits. For production, transactional email services are recommended.

Security best practices
- Put all secrets in `server/.env` and add `.env` to `.gitignore`.
- Restrict the OAuth client to only the redirect URIs you use.
- For higher volume production use a transactional provider.

Alternative: SMTP username/password
- If you prefer SMTP, set `MAIL_MODE=smtp` and configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS` in `.env`.
- Example Nodemailer SMTP transport:

```js
nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});
````

Final checklist before sending emails from the app

- [ ] `server/.env` filled with correct Gmail OAuth values or SMTP credentials
- [ ] `MAIL_MODE` set to `gmail_oauth2` (or `smtp`)
- [ ] `server` dependencies installed (`npm install` in `server/`)
- [ ] Server running: `npm start` in `server/`
- [ ] Client configured to send to the server (`app.js` uses `http://localhost:3000` for local testing)

If you'd like, I can:

- Add a tiny helper endpoint in `server/` to perform the OAuth2 authorization flow and capture refresh tokens for you (Caveat: this still requires you to sign-in interactively).
- Add an example that accepts a base64 PDF from the client and sends it as an attachment.

---

File: `server/GMAIL_OAUTH_SETUP.md` created.
