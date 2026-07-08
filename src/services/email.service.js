import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.BREVO_HOST || 'smtp-relay.brevo.com',
  port: parseInt(process.env.BREVO_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.BREVO_USER,
    pass: process.env.BREVO_SMTP_KEY,
  },
});

const FROM_ADDRESS = process.env.BREVO_FROM || `ShopApp <${process.env.BREVO_USER}>`;

export const sendEmail = async ({ to, subject, html }) => {
  try {
    await transporter.sendMail({ from: FROM_ADDRESS, to, subject, html });
  } catch (err) {
    console.error('[EMAIL] Failed to send to:', to, '|', err.message);
    throw err;
  }
};
