export const orderDeliveredTemplate = ({ name, orderId }) => ({
  subject: `Order ${orderId} delivered — How was your experience?`,
  html: `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px">
      <h2 style="color:#111827;margin-top:0">Order Delivered!</h2>
      <p style="color:#374151">Hi ${name},</p>
      <p style="color:#374151">Your order <strong>${orderId}</strong> has been delivered. We hope you love your purchase!</p>
      <p style="color:#374151">Please take a moment to leave a review — it helps other shoppers.</p>
      <p style="color:#6b7280;font-size:14px;margin-top:24px">Thank you for shopping with ShopApp!</p>
    </div>
  `,
});
