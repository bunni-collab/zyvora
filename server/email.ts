import nodemailer from 'nodemailer';
import type { Order } from '../src/types.ts';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendOwnerOrderNotification(
  order: Order,
  ownerEmail: string,
): Promise<'sent' | 'queued_no_smtp' | 'failed'> {
  if (!ownerEmail || !ownerEmail.includes('@')) {
    return 'queued_no_smtp';
  }

  if (!isSmtpConfigured()) {
    console.info(
      `[ZYVORA Order Notification] SMTP not configured — order ${order.trackingNumber} recorded for owner inbox ${ownerEmail}.`,
    );
    return 'queued_no_smtp';
  }

  try {
    const port = Number(process.env.SMTP_PORT || '587');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const itemsRows = order.items
      .map(
        (item) => `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #e5e9e6;">${escapeHtml(item.productName)}</td>
          <td style="padding:10px;border-bottom:1px solid #e5e9e6;">${escapeHtml(item.selectedColor)}</td>
          <td style="padding:10px;border-bottom:1px solid #e5e9e6;text-align:center;">${item.quantity}</td>
          <td style="padding:10px;border-bottom:1px solid #e5e9e6;text-align:right;">PKR ${item.lineTotalPkr.toLocaleString('en-PK')}</td>
        </tr>`,
      )
      .join('');

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#0f1714;">
        <div style="background:#0f1714;color:#ffffff;padding:24px;border-radius:12px 12px 0 0;">
          <h1 style="margin:0;font-size:20px;letter-spacing:0.08em;">ZYVORA</h1>
          <p style="margin:6px 0 0;color:#b8c7be;font-size:13px;">New Cash on Delivery Order Received</p>
        </div>
        <div style="padding:24px;border:1px solid #e5e9e6;border-top:none;border-radius:0 0 12px 12px;">
          <p style="margin:0 0 16px;"><strong>Tracking Number:</strong> ${escapeHtml(order.trackingNumber)}</p>
          <p style="margin:0 0 6px;"><strong>Customer:</strong> ${escapeHtml(order.customerName)}</p>
          <p style="margin:0 0 6px;"><strong>Phone:</strong> ${escapeHtml(order.phone)}</p>
          <p style="margin:0 0 6px;"><strong>City:</strong> ${escapeHtml(order.city)}</p>
          <p style="margin:0 0 16px;"><strong>Delivery Address:</strong> ${escapeHtml(order.address)}</p>
          ${order.notes ? `<p style="margin:0 0 16px;"><strong>Notes:</strong> ${escapeHtml(order.notes)}</p>` : ''}
          <table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:14px;">
            <thead>
              <tr style="background:#f5f7f5;text-align:left;">
                <th style="padding:10px;">Product</th>
                <th style="padding:10px;">Color</th>
                <th style="padding:10px;text-align:center;">Qty</th>
                <th style="padding:10px;text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>${itemsRows}</tbody>
          </table>
          <p style="margin:4px 0;text-align:right;">Subtotal: PKR ${order.subtotalPkr.toLocaleString('en-PK')}</p>
          <p style="margin:4px 0;text-align:right;">Shipping: ${order.shippingPkr === 0 ? 'Free' : `PKR ${order.shippingPkr.toLocaleString('en-PK')}`}</p>
          <p style="margin:8px 0 0;text-align:right;font-size:18px;color:#0d6b3c;"><strong>Total (COD): PKR ${order.totalPkr.toLocaleString('en-PK')}</strong></p>
        </div>
      </div>`;

    await transporter.sendMail({
      from: process.env.SMTP_FROM || `ZYVORA Orders <${process.env.SMTP_USER}>`,
      to: ownerEmail,
      subject: `New ZYVORA Order ${order.trackingNumber} — PKR ${order.totalPkr.toLocaleString('en-PK')}`,
      html,
    });

    return 'sent';
  } catch (err) {
    console.error('Failed to send owner order email:', err);
    return 'failed';
  }
}
