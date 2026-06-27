export const otpEmailTemplate = ({ name, otp, ttlMinutes = 10 }) => ({
  subject: 'Verify your email — ShopApp',
  html: `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px">
      <h2 style="color:#111827;margin-top:0">Email Verification</h2>
      <p style="color:#374151">Hi ${name},</p>
      <p style="color:#374151">Your one-time password (OTP) to verify your email:</p>
      <div style="background:#f3f4f6;border-radius:6px;padding:20px;text-align:center;margin:24px 0">
        <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#111827">${otp}</span>
      </div>
      <p style="color:#6b7280;font-size:14px">This OTP expires in <strong>${ttlMinutes} minutes</strong>. Do not share it with anyone.</p>
      <p style="color:#6b7280;font-size:14px">If you didn't create an account, you can safely ignore this email.</p>
    </div>
  `,
});
