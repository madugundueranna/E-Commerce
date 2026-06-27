export const orderShippedTemplate = ({ name, orderId, trackingNumber, estimatedDelivery }) => ({
  subject: `Your order ${orderId} has been shipped!`,
  html: `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px">
      <h2 style="color:#111827;margin-top:0">Your order is on the way!</h2>
      <p style="color:#374151">Hi ${name},</p>
      <p style="color:#374151">Order <strong>${orderId}</strong> has been shipped.</p>
      ${trackingNumber ? `<p style="color:#374151">Tracking number: <strong>${trackingNumber}</strong></p>` : ''}
      ${estimatedDelivery ? `<p style="color:#374151">Expected delivery: <strong>${new Date(estimatedDelivery).toDateString()}</strong></p>` : ''}
      <p style="color:#6b7280;font-size:14px;margin-top:24px">Thank you for shopping with ShopApp!</p>
    </div>
  `,
});
