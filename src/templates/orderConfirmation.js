export const orderConfirmationTemplate = ({ name, orderId, items, total, estimatedDelivery }) => ({
  subject: `Order Confirmed — ${orderId}`,
  html: `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px">
      <h2 style="color:#111827;margin-top:0">Order Confirmed!</h2>
      <p style="color:#374151">Hi ${name}, your order <strong>${orderId}</strong> has been placed successfully.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <thead>
          <tr style="background:#f3f4f6">
            <th style="text-align:left;padding:10px;font-size:14px">Item</th>
            <th style="text-align:right;padding:10px;font-size:14px">Qty</th>
            <th style="text-align:right;padding:10px;font-size:14px">Price</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item) => `
            <tr>
              <td style="padding:10px;font-size:14px;border-bottom:1px solid #f3f4f6">${item.name}</td>
              <td style="text-align:right;padding:10px;font-size:14px;border-bottom:1px solid #f3f4f6">${item.quantity}</td>
              <td style="text-align:right;padding:10px;font-size:14px;border-bottom:1px solid #f3f4f6">₹${(item.price / 100).toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <p style="text-align:right;font-weight:700;font-size:16px">Total: ₹${(total / 100).toFixed(2)}</p>
      ${estimatedDelivery ? `<p style="color:#374151">Estimated delivery: <strong>${new Date(estimatedDelivery).toDateString()}</strong></p>` : ''}
      <p style="color:#6b7280;font-size:14px;margin-top:24px">Thank you for shopping with ShopApp!</p>
    </div>
  `,
});
