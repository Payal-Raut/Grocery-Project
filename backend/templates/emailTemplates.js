const escapeHtml = (str = "") =>
    String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

const wrapLayout = ({ title, preheader = "", bodyHtml }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#059669,#047857);padding:28px 32px;text-align:left;">
              <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:800;letter-spacing:-0.5px;">Grocify</h1>
              <p style="margin:4px 0 0;color:#d1fae5;font-size:12px;letter-spacing:0.8px;text-transform:uppercase;font-weight:600;">Fresh Groceries Delivered Fast</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px;">
              ${bodyHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:#f8fafc;padding:20px 32px;border-top:1px solid #e2e8f0;text-align:center;font-size:12px;color:#64748b;">
              <p style="margin:0 0 6px;">Need help? Visit Grocify Customer Support or reply to this email.</p>
              <p style="margin:0;">&copy; ${new Date().getFullYear()} Grocify Technologies. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

export const verificationEmailTemplate = ({ name, verifyUrl }) =>
    wrapLayout({
        title: "Verify your Grocify account",
        preheader: "Confirm your email address to activate your Grocify account.",
        bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Verify your email address</h2>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
                Hi ${escapeHtml(name || "there")}, thanks for joining <strong>Grocify</strong>! Please confirm your email address by clicking the button below. This link is valid for 24 hours.
            </p>
            <p style="margin:24px 0;">
                <a href="${escapeHtml(verifyUrl)}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;">
                    Verify Email Address
                </a>
            </p>
            <p style="margin:0;font-size:12px;color:#64748b;word-break:break-all;">
                If the button doesn't work, copy and paste this link:<br/>${escapeHtml(verifyUrl)}
            </p>
        `,
    });

export const welcomeEmailTemplate = ({ name, shopUrl }) =>
    wrapLayout({
        title: "Welcome to Grocify!",
        preheader: "Farm-fresh groceries delivered straight to your doorstep.",
        bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Welcome to Grocify, ${escapeHtml(name || "Friend")}!</h2>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
                Your account is ready. Browse organic vegetables, seasonal fruits, fresh dairy, bakery staples, and daily essentials with fast doorstep delivery.
            </p>
            <p style="margin:24px 0;">
                <a href="${escapeHtml(shopUrl)}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;">
                    Start Shopping
                </a>
            </p>
        `,
    });

export const passwordResetTemplate = ({ name, resetUrl }) =>
    wrapLayout({
        title: "Reset your Grocify password",
        preheader: "Use this link to reset your password within 30 minutes.",
        bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Password Reset Request</h2>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
                Hi ${escapeHtml(name || "there")}, we received a request to reset your Grocify password. Click the button below to choose a new password. This link expires in 30 minutes.
            </p>
            <p style="margin:24px 0;">
                <a href="${escapeHtml(resetUrl)}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:10px;">
                    Reset Password
                </a>
            </p>
            <p style="margin:0;font-size:12px;color:#64748b;">
                If you didn't request this, you can safely ignore this email.
            </p>
        `,
    });

export const orderConfirmationTemplate = ({ order }) => {
    const itemsRows = (order.items || [])
        .map(
            (item) => `
            <tr>
              <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;color:#334155;">
                ${escapeHtml(item.name || "Grocery Item")} &times; ${Number(item.quantity) || 1}
              </td>
              <td align="right" style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;font-weight:600;color:#0f172a;">
                &#8377;${(Number(item.price) || 0) * (Number(item.quantity) || 1)}
              </td>
            </tr>`
        )
        .join("");

    return wrapLayout({
        title: `Order Confirmed #${String(order._id || "").slice(-8)}`,
        preheader: `Thank you for your Grocify order of ₹${order.amount}.`,
        bodyHtml: `
            <h2 style="margin:0 0 8px;font-size:20px;color:#0f172a;">Order Confirmed!</h2>
            <p style="margin:0 0 18px;font-size:14px;color:#475569;">
                Hi ${escapeHtml(order.address?.firstName || "Customer")}, we've received your order <strong>#${escapeHtml(String(order._id || "").slice(-8))}</strong>.
            </p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:16px;">
              ${itemsRows}
              <tr>
                <td style="padding:12px 0 0;font-size:14px;font-weight:700;color:#0f172a;">Total Amount</td>
                <td align="right" style="padding:12px 0 0;font-size:16px;font-weight:800;color:#059669;">&#8377;${escapeHtml(order.amount)}</td>
              </tr>
            </table>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:12px;color:#475569;">
              <strong>Payment Method:</strong> ${escapeHtml(order.paymentMethod || "COD")} (${order.isPaid ? "Paid" : "Pay on Delivery"})<br/>
              <strong>Delivering To:</strong> ${escapeHtml(order.address?.street || "")}, ${escapeHtml(order.address?.city || "")} ${escapeHtml(order.address?.zipCode || order.address?.zipcode || "")}
            </div>
        `,
    });
};

export const paymentConfirmationTemplate = ({ order }) =>
    wrapLayout({
        title: `Payment Received for Order #${String(order._id || "").slice(-8)}`,
        preheader: `Payment of ₹${order.amount} confirmed.`,
        bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Payment Confirmation</h2>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
                We have successfully received your payment of <strong>&#8377;${escapeHtml(order.amount)}</strong> for order <strong>#${escapeHtml(String(order._id || "").slice(-8))}</strong>.
            </p>
            <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:12px 16px;font-size:13px;color:#065f46;">
                <strong>Transaction ID:</strong> ${escapeHtml(order.transactionId || "N/A")}<br/>
                <strong>Method:</strong> ${escapeHtml(order.paymentMethod || "Razorpay Online")}
            </div>
        `,
    });

export const orderStatusUpdateTemplate = ({ order, status }) =>
    wrapLayout({
        title: `Order #${String(order._id || "").slice(-8)} is now ${status}`,
        preheader: `Your Grocify order status has changed to ${status}.`,
        bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Order Status Updated</h2>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
                Hi ${escapeHtml(order.address?.firstName || "Customer")}, your order <strong>#${escapeHtml(String(order._id || "").slice(-8))}</strong> has been updated to:
            </p>
            <p style="display:inline-block;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;padding:8px 16px;border-radius:999px;font-weight:700;font-size:14px;margin:0 0 16px;">
                ${escapeHtml(status)}
            </p>
            <p style="margin:0;font-size:13px;color:#64748b;">
                Thank you for shopping fresh with Grocify.
            </p>
        `,
    });

export const orderCancellationTemplate = ({ order, reason }) =>
    wrapLayout({
        title: `Order #${String(order._id || "").slice(-8)} Cancelled`,
        preheader: "Your Grocify order cancellation has been processed.",
        bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Order Cancelled</h2>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
                Your order <strong>#${escapeHtml(String(order._id || "").slice(-8))}</strong> (Amount: &#8377;${escapeHtml(order.amount)}) has been cancelled.
            </p>
            ${reason ? `<p style="margin:0 0 16px;font-size:13px;color:#475569;"><strong>Reason:</strong> ${escapeHtml(reason)}</p>` : ""}
            <p style="margin:0;font-size:13px;color:#64748b;">
                ${order.isPaid ? "If you paid online, your refund has been initiated and will reflect in 5-7 business days." : "No online payment was charged for this order."}
            </p>
        `,
    });

export const returnStatusTemplate = ({ order, status, notes = "" }) =>
    wrapLayout({
        title: `Return Update for Order #${String(order._id || "").slice(-8)}`,
        preheader: `Return request status: ${status}`,
        bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Return Request Update</h2>
            <p style="margin:0 0 16px;font-size:14px;color:#475569;">
                Your return request for order <strong>#${escapeHtml(String(order._id || "").slice(-8))}</strong> is now: <strong>${escapeHtml(status)}</strong>.
            </p>
            ${notes ? `<p style="margin:0;font-size:13px;color:#64748b;">${escapeHtml(notes)}</p>` : ""}
        `,
    });

export const refundConfirmationTemplate = ({ order, refundAmount, refundId }) =>
    wrapLayout({
        title: `Refund Processed for Order #${String(order._id || "").slice(-8)}`,
        preheader: `Refund of ₹${refundAmount} has been initiated.`,
        bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Refund Confirmation</h2>
            <p style="margin:0 0 16px;font-size:14px;color:#475569;">
                A refund of <strong>&#8377;${escapeHtml(refundAmount)}</strong> for order <strong>#${escapeHtml(String(order._id || "").slice(-8))}</strong> has been processed.
            </p>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:13px;color:#334155;">
                <strong>Refund Reference:</strong> ${escapeHtml(refundId || "Processing")}
            </div>
        `,
    });

export const replacementConfirmationTemplate = ({ order, status, replacementOrderId }) =>
    wrapLayout({
        title: `Replacement Update for Order #${String(order._id || "").slice(-8)}`,
        preheader: `Replacement status: ${status}`,
        bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:20px;color:#0f172a;">Replacement Order Update</h2>
            <p style="margin:0 0 16px;font-size:14px;color:#475569;">
                Your replacement request for order <strong>#${escapeHtml(String(order._id || "").slice(-8))}</strong> has been updated to: <strong>${escapeHtml(status)}</strong>.
            </p>
            ${replacementOrderId ? `<p style="margin:0;font-size:13px;color:#059669;font-weight:600;">Replacement Order ID: #${escapeHtml(String(replacementOrderId).slice(-8))}</p>` : ""}
        `,
    });