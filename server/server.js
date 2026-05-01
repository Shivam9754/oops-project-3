require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const PORT = process.env.PORT || 3000;

// In-memory storage for exit passes (with 30-minute expiry)
const exitPasses = new Map();
function createTransporter() {
  const mode = process.env.MAIL_MODE || 'smtp';
  
  if (mode === 'gmail_oauth2') {
    return nodemailer.createTransport({  // ← CHANGED: createTransport (not createTransporter)
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: process.env.GMAIL_USER,
        clientId: process.env.GMAIL_CLIENT_ID,
        clientSecret: process.env.GMAIL_CLIENT_SECRET,
        refreshToken: process.env.GMAIL_REFRESH_TOKEN
      }
    });
  }
  
  // Fallback to simple Gmail SMTP
  return nodemailer.createTransport({  // ← CHANGED: createTransport (not createTransporter)
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD
    }
  });
}

// Original booking email endpoint
app.post('/send-booking-email', async (req, res) => {
  try {
    const payload = req.body || {};
    const {
      userEmail,
      userName,
      bookingId,
      parkingName,
      slotNumber,
      startTime,
      endTime,
      amount,
      vehicleNumber,
      userUid
    } = payload;

    if (!userEmail || !bookingId) {
      return res.status(400).json({ error: 'userEmail and bookingId are required' });
    }

    const transporter = createTransporter();
    const fromName = process.env.FROM_NAME || 'Smart Parking';
    const fromEmail = process.env.FROM_EMAIL || process.env.GMAIL_USER;
    const subject = `Booking Confirmation - ${bookingId}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; }
    .header { background: #0f3460; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .details { background: #f4f4f4; padding: 15px; margin: 15px 0; border-radius: 5px; }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>Booking Confirmation</h1>
  </div>
  <div class="content">
    <p>Hi <strong>${userName || 'Guest'}</strong>,</p>
    <p>Thank you for your booking. Here are your parking details:</p>
    <div class="details">
      <p><strong>Booking ID:</strong> ${bookingId}</p>
      <p><strong>Parking Location:</strong> ${parkingName || 'N/A'}</p>
      <p><strong>Slot Number:</strong> ${slotNumber || 'N/A'}</p>
      <p><strong>Vehicle Number:</strong> ${vehicleNumber || 'N/A'}</p>
      <p><strong>Start Time:</strong> ${startTime || 'N/A'}</p>
      <p><strong>End Time:</strong> ${endTime || 'N/A'}</p>
      <p><strong>Amount:</strong> ₹${amount || '0'}</p>
    </div>
    <p>Please arrive at the parking location on time. Your slot will be reserved for you.</p>
  </div>
  <div class="footer">
    <p>Thank you for using Smart Parking System</p>
  </div>
</body>
</html>
    `;

    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: userEmail,
      subject: subject,
      html: html
    });

    res.json({ success: true, message: 'Booking email sent successfully' });
  } catch (err) {
    console.error('Email error:', err);
    res.status(500).json({ error: err.message });
  }
});

// NEW: Exit pass generation endpoint
app.get('/exit-pass', async (req, res) => {
  try {
    const { bookingId } = req.query;

    if (!bookingId) {
      return res.status(400).send('<h1>Error: Booking ID required</h1>');
    }

    // Check if exit pass already exists and is valid
    const existing = exitPasses.get(bookingId);
    if (existing && (Date.now() - existing.createdAt < 30 * 60 * 1000)) {
      // Return existing pass if less than 30 minutes old
      return res.send(existing.html);
    }

    // Generate new exit pass
    const exitCode = `EXIT-${bookingId}-${Date.now().toString(36).toUpperCase()}`;
    const createdAt = Date.now();
    const expiryTime = new Date(createdAt + 30 * 60 * 1000).toLocaleString();

    const exitPassHTML = generateExitPassHTML(bookingId, exitCode, expiryTime);

    // Store the pass
    exitPasses.set(bookingId, {
      exitCode,
      createdAt,
      html: exitPassHTML
    });

    // Clean up old passes (older than 1 hour)
    for (const [key, value] of exitPasses.entries()) {
      if (Date.now() - value.createdAt > 60 * 60 * 1000) {
        exitPasses.delete(key);
      }
    }

    res.send(exitPassHTML);
  } catch (err) {
    console.error('Exit pass error:', err);
    res.status(500).send('<h1>Error generating exit pass</h1>');
  }
});

// NEW: Exit pass email endpoint
app.post('/send-exit-pass-email', async (req, res) => {
  try {
    const { bookingId, userEmail, userName, parkingName, slotNumber, vehicleNumber } = req.body;

    if (!bookingId || !userEmail) {
      return res.status(400).json({ error: 'bookingId and userEmail are required' });
    }

    const exitCode = `EXIT-${bookingId}-${Date.now().toString(36).toUpperCase()}`;
    const createdAt = Date.now();
    const expiryTime = new Date(createdAt + 30 * 60 * 1000).toLocaleString();

    const transporter = createTransporter();
    const fromName = process.env.FROM_NAME || 'Smart Parking';
    const fromEmail = process.env.FROM_EMAIL || process.env.GMAIL_USER;
    
    const exitPassLink = `http://localhost:${PORT}/exit-pass?bookingId=${bookingId}`;
    const exitPassHTML = generateExitPassEmailHTML(bookingId, exitCode, expiryTime, parkingName, slotNumber, vehicleNumber, exitPassLink);

    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: userEmail,
      subject: `Exit Pass - ${bookingId}`,
      html: exitPassHTML
    });

    res.json({ success: true, message: 'Exit pass email sent successfully', exitCode });
  } catch (err) {
    console.error('Exit pass email error:', err);
    res.status(500).json({ error: err.message });
  }
});

function generateExitPassHTML(bookingId, exitCode, expiryTime) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Exit Pass - ${bookingId}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .exit-pass {
      background: white;
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      max-width: 500px;
      width: 100%;
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #0f3460 0%, #16213e 100%);
      color: white;
      padding: 30px;
      text-align: center;
    }
    .header h1 {
      font-size: 28px;
      margin-bottom: 10px;
    }
    .header p {
      opacity: 0.9;
      font-size: 14px;
    }
    .exit-code-container {
      background: #f8f9fa;
      padding: 30px;
      text-align: center;
      border-bottom: 3px dashed #dee2e6;
    }
    .exit-code-label {
      font-size: 12px;
      text-transform: uppercase;
      color: #6c757d;
      margin-bottom: 10px;
      font-weight: 600;
      letter-spacing: 1px;
    }
    .exit-code {
      font-size: 32px;
      font-weight: bold;
      color: #0f3460;
      font-family: 'Courier New', monospace;
      letter-spacing: 2px;
      word-break: break-all;
      margin: 10px 0;
    }
    .content {
      padding: 30px;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 15px 0;
      border-bottom: 1px solid #e9ecef;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .info-label {
      color: #6c757d;
      font-size: 14px;
      font-weight: 500;
    }
    .info-value {
      color: #212529;
      font-weight: 600;
      text-align: right;
    }
    .warning-box {
      background: #fff3cd;
      border: 2px solid #ffc107;
      border-radius: 10px;
      padding: 20px;
      margin: 20px 0;
    }
    .warning-box h3 {
      color: #856404;
      font-size: 16px;
      margin-bottom: 10px;
      display: flex;
      align-items: center;
    }
    .warning-box h3::before {
      content: "⚠️";
      margin-right: 8px;
      font-size: 20px;
    }
    .warning-box p {
      color: #856404;
      font-size: 14px;
      line-height: 1.6;
    }
    .instructions {
      background: #e7f3ff;
      border-left: 4px solid #2196F3;
      padding: 20px;
      border-radius: 5px;
      margin-top: 20px;
    }
    .instructions h3 {
      color: #1976D2;
      font-size: 16px;
      margin-bottom: 10px;
    }
    .instructions ol {
      margin-left: 20px;
      color: #424242;
      font-size: 14px;
      line-height: 1.8;
    }
    .instructions li {
      margin-bottom: 8px;
    }
    .download-btn {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      padding: 15px 30px;
      border-radius: 10px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      width: 100%;
      margin-top: 20px;
      transition: transform 0.2s;
    }
    .download-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
    }
    .footer {
      background: #f8f9fa;
      padding: 20px;
      text-align: center;
      color: #6c757d;
      font-size: 12px;
    }
    @media print {
      body { background: white; }
      .download-btn { display: none; }
    }
  </style>
</head>
<body>
  <div class="exit-pass">
    <div class="header">
      <h1>🚗 Exit Pass</h1>
      <p>Smart Parking System</p>
    </div>

    <div class="exit-code-container">
      <div class="exit-code-label">Your Exit Code</div>
      <div class="exit-code" id="exitCode">${exitCode}</div>
      <p style="font-size: 12px; color: #6c757d; margin-top: 10px;">
        Show this code at the exit machine
      </p>
    </div>

    <div class="content">
      <div class="info-row">
        <span class="info-label">Booking ID</span>
        <span class="info-value">${bookingId}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Valid Until</span>
        <span class="info-value">${expiryTime}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Status</span>
        <span class="info-value" style="color: #28a745;">✓ Active</span>
      </div>

      <div class="warning-box">
        <h3>Important Notice</h3>
        <p>⏰ This exit code is valid for <strong>30 minutes only</strong> from the time of generation. Please proceed to the exit machine immediately.</p>
      </div>

      <div class="instructions">
        <h3>Exit Instructions</h3>
        <ol>
          <li>Drive to the nearest exit machine at your parking location</li>
          <li>Enter the exit code shown above in the machine</li>
          <li>Wait for the barrier to open</li>
          <li>Drive through safely and have a great day!</li>
        </ol>
      </div>

      <button class="download-btn" onclick="downloadPass()">
        📥 Download Exit Pass
      </button>
    </div>

    <div class="footer">
      <p>Thank you for using Smart Parking System</p>
      <p>For assistance, contact support@smartparking.com</p>
    </div>
  </div>

  <script>
    function downloadPass() {
      const exitCode = document.getElementById('exitCode').textContent;
      const content = \`Exit Pass - Smart Parking System
      
Booking ID: ${bookingId}
Exit Code: \${exitCode}
Valid Until: ${expiryTime}

INSTRUCTIONS:
1. Drive to the nearest exit machine
2. Enter the exit code: \${exitCode}
3. Wait for barrier to open
4. Drive through safely

⚠️ This code is valid for 30 minutes only.

Thank you for using Smart Parking System!\`;

      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = \`exit-pass-${bookingId}.txt\`;
      a.click();
      URL.revokeObjectURL(url);
    }

    // Copy exit code on click
    document.getElementById('exitCode').addEventListener('click', function() {
      navigator.clipboard.writeText(this.textContent).then(() => {
        alert('Exit code copied to clipboard!');
      });
    });
  </script>
</body>
</html>
  `;
}

function generateExitPassEmailHTML(bookingId, exitCode, expiryTime, parkingName, slotNumber, vehicleNumber, exitPassLink) {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; }
    .header { background: #0f3460; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .exit-code-box {
      background: #f8f9fa;
      border: 3px dashed #0f3460;
      padding: 20px;
      text-align: center;
      margin: 20px 0;
      border-radius: 10px;
    }
    .exit-code {
      font-size: 32px;
      font-weight: bold;
      color: #0f3460;
      font-family: 'Courier New', monospace;
      letter-spacing: 2px;
    }
    .details { background: #f4f4f4; padding: 15px; margin: 15px 0; border-radius: 5px; }
    .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 15px 0; }
    .button {
      background: #0f3460;
      color: white;
      padding: 15px 30px;
      text-decoration: none;
      border-radius: 5px;
      display: inline-block;
      margin: 10px 0;
    }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🚗 Your Exit Pass is Ready!</h1>
  </div>
  <div class="content">
    <p>Your parking session is complete. Here's your exit pass:</p>
    
    <div class="exit-code-box">
      <p style="margin: 0 0 10px 0; color: #666; font-size: 12px;">YOUR EXIT CODE</p>
      <div class="exit-code">${exitCode}</div>
    </div>

    <div class="details">
      <p><strong>Booking ID:</strong> ${bookingId}</p>
      <p><strong>Parking Location:</strong> ${parkingName || 'N/A'}</p>
      <p><strong>Slot Number:</strong> ${slotNumber || 'N/A'}</p>
      <p><strong>Vehicle Number:</strong> ${vehicleNumber || 'N/A'}</p>
      <p><strong>Valid Until:</strong> ${expiryTime}</p>
    </div>

    <div class="warning">
      <p style="margin: 0;"><strong>⚠️ Important:</strong> This exit code is valid for <strong>30 minutes only</strong>. Please proceed to the exit machine immediately.</p>
    </div>

    <h3>Exit Instructions:</h3>
    <ol>
      <li>Drive to the nearest exit machine at your parking location</li>
      <li>Enter the exit code: <strong>${exitCode}</strong></li>
      <li>Wait for the barrier to open</li>
      <li>Drive through safely</li>
    </ol>

    <p style="text-align: center;">
      <a href="${exitPassLink}" class="button">View Full Exit Pass</a>
    </p>
  </div>
  <div class="footer">
    <p>Thank you for using Smart Parking System</p>
  </div>
</body>
</html>
  `;
}

app.listen(PORT, () => {
  console.log(`✅ Email server running on http://localhost:${PORT}`);
  console.log(`📧 Exit pass endpoint: http://localhost:${PORT}/exit-pass?bookingId=YOUR_BOOKING_ID`);
});
