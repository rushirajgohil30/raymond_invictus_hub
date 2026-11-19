import path from "node:path";
import nodemailer from "nodemailer";
import { configLabel } from "@/lib/leads";
import { getEmailSettings } from "@/lib/settings";

// Header image: public/email/banner.jpg (email me attach hokar jaati hai)
const HEADER_IMAGE_PATH = path.join(process.cwd(), "public", "email", "banner.jpg");
const HEADER_CID = "header-banner@raymond";

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

function buildEnquiryEmail(lead, intro) {
  const rows = [
    ["Name", lead.name],
    ["Phone", lead.phone],
    ["Email", lead.email],
    ["Configuration", configLabel(lead.configuration)],
    ["Preferred Visit Date", lead.visitDate],
  ];

  const rowsHtml = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 16px;border-bottom:1px solid #eee;color:#666;width:40%;">${escapeHtml(label)}</td>
          <td style="padding:10px 16px;border-bottom:1px solid #eee;color:#111;font-weight:600;">${escapeHtml(value)}</td>
        </tr>`
    )
    .join("");

  const introHtml = intro
    ? `<p style="margin:12px 0 0;font-size:14px;color:#444;line-height:1.5;">${escapeHtml(intro)}</p>`
    : "";

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:24px 0;">
      <tr><td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;">
          <!-- Upar: email image -->
          <tr><td>
            <img src="cid:${HEADER_CID}" alt="Raymond Realty" width="600" style="display:block;width:100%;height:auto;border:0;" />
          </td></tr>
          <!-- Niche: form details -->
          <tr><td style="padding:24px 24px 8px;">
            <h2 style="margin:0;font-size:20px;color:#111;">New Enquiry Received</h2>
            ${introHtml}
          </td></tr>
          <tr><td style="padding:0 24px 24px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #eee;font-size:14px;">
              ${rowsHtml}
            </table>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

  const text = (intro ? `${intro}\n\n` : "") + rows.map(([l, v]) => `${l}: ${v}`).join("\n");
  return { html, text };
}

export async function sendEnquiryEmail(lead) {
  // Settings come from the admin panel (Settings > Email Settings).
  const cfg = await getEmailSettings();
  if (cfg.is_smtp !== "1" || !cfg.host || !cfg.mail_to) {
    console.warn("Mail skipped: SMTP disabled or host / notification email not configured");
    return;
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: Number(cfg.port) || 587,
    secure: cfg.secure === "ssl",
    requireTLS: cfg.secure === "tls",
    ignoreTLS: cfg.secure === "none",
    auth: cfg.username ? { user: cfg.username, pass: cfg.password } : undefined,
    logger: cfg.smtp_debug === "1",
    debug: cfg.smtp_debug === "1",
  });

  const fromAddress = cfg.sender_email || cfg.username;
  const { html, text } = buildEnquiryEmail(lead, cfg.mail_message);
  await transporter.sendMail({
    from: cfg.sender_name ? { name: cfg.sender_name, address: fromAddress } : fromAddress,
    to: cfg.mail_to,
    bcc: cfg.bcc || undefined,
    replyTo: lead.email,
    subject: cfg.subject || `New Enquiry: ${lead.name}`,
    html,
    text,
    attachments: [
      {
        filename: "banner.jpg",
        path: HEADER_IMAGE_PATH,
        cid: HEADER_CID,
      },
    ],
  });
}
