# Smart Parking Mailer

This small Express server provides a single endpoint to send booking confirmation emails for the Smart Parking app.

Setup

1. Copy `.env.example` to `.env` and fill values.

2. Install dependencies:

```powershell
cd server; npm install
```

3. Start the server:

```powershell
npm start
```

Options

- `MAIL_MODE` can be `smtp` (simpler) or `gmail_oauth2` (recommended for Gmail using OAuth2 refresh tokens).
- For `gmail_oauth2`, you'll need to set up OAuth2 credentials and obtain a refresh token for the sending account.

API

POST /send-booking-email

- Payload: JSON containing at least `userEmail` and `bookingId`. Recommended fields:
  - `userEmail`, `userName`, `bookingId`, `parkingName`, `slotNumber`, `startTime`, `endTime`, `amount`, `vehicleNumber`, `userUid`
- Returns: `{ ok: true, messageId, response }` on success

GET /health

- Returns `{ ok: true }` if server is running

Security

- Store credentials only in server `.env` and never in client code.
- For production, prefer Gmail OAuth2 or a transactional email service (SendGrid, Mailgun).
