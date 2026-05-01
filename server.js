require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const PORT = process.env.PORT || 3000;

function createTransporter() {
    const mode = process.env.MAIL_MODE || 'smtp';
    
    if (mode === 'gmail_oauth2') {
        // OAuth2 transport (requires tokens and client id/secret)
        return nodemailer.createTransport({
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

    // fallback to SMTP
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });
}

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
        const fromEmail = process.env.FROM_EMAIL || process.env.SMTP_USER || process.env.GMAIL_USER;

        const subject = `Booking Confirmation - ${bookingId}`;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(135deg, #0f3460 0%, #16213e 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
                    .content { background: #f4f4f4; padding: 20px; border-radius: 0 0 10px 10px; }
                    .detail-row { background: white; padding: 12px; margin: 8px 0; border-radius: 5px; display: flex; }
                    .detail-label { font-weight: bold; width: 180px; color: #0f3460; }
                    .detail-value { flex: 1; }
                    .footer { text-align: center; margin-top: 20px; color: #777; font-size: 0.9em; }
                    .button { background: #27ae60; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 15px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🚗 Smart Parking</h1>
                        <p>Booking Confirmation</p>
                    </div>
                    <div class="content">
                        <p>Hi <strong>${userName || 'Guest'}</strong>,</p>
                        <p>Thank you for your booking. Here are your parking details:</p>
                        
                        <div class="detail-row">
                            <span class="detail-label">Booking ID:</span>
                            <span class="detail-value">${bookingId}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Parking Location:</span>
                            <span class="detail-value">${parkingName}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Slot Number:</span>
                            <span class="detail-value">${slotNumber}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Vehicle Number:</span>
                            <span class="detail-value">${vehicleNumber}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Start Time:</span>
                            <span class="detail-value">${new Date(startTime).toLocaleString()}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">End Time:</span>
                            <span class="detail-value">${new Date(endTime).toLocaleString()}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Amount:</span>
                            <span class="detail-value">₹${amount}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">User ID:</span>
                            <span class="detail-value">${userUid}</span>
                        </div>
                        
                        <p style="margin-top: 20px;">Please arrive at the parking location on time. Your slot will be reserved for you.</p>
                        
                        <div class="footer">
                            <p>If you need to modify your booking, please contact us.</p>
                            <p>Regards,<br/><strong>${fromName}</strong></p>
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `;

        const mailOptions = {
            from: `${fromName} <${fromEmail}>`,
            to: userEmail,
            subject,
            html
        };

        const info = await transporter.sendMail(mailOptions);
        
        console.log(`✅ Email sent to ${userEmail} - MessageID: ${info.messageId}`);
        res.json({ ok: true, messageId: info.messageId, response: info.response });
        
    } catch (err) {
        console.error('❌ Failed to send booking email', err);
        res.status(500).json({ error: 'Failed to send email', details: err.message });
    }
});

app.get('/health', (req, res) => res.json({ ok: true, message: 'Email server is running' }));

app.listen(PORT, () => {
    console.log(`\n🚀 Email server running on port ${PORT}`);
    console.log(`📧 Mail mode: ${process.env.MAIL_MODE || 'smtp'}`);
    console.log(`✅ Health check: http://localhost:${PORT}/health\n`);
});