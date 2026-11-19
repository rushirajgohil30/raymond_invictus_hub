// Field definitions for the admin "Settings" page. No server-only imports here,
// so the same lists are used by the forms (client) and the validators (server).

export const EMAIL_GROUP = "email";
export const SEO_GROUP = "seo";

// type: text | email | emailList | number | password | select | textarea | verification
// wide: true makes the field span the full row.
export const EMAIL_FIELDS = [
  { key: "sender_email", label: "Sender Email", type: "email", required: true, placeholder: "noreply@example.com" },
  { key: "sender_name", label: "Sender Name", type: "text", required: true, placeholder: "Raymond Realty" },
  { key: "mail_to", label: "Enquiry Notification To", type: "emailList", required: true, placeholder: "admin@example.com, admin2@example.com" },
  {
    key: "is_smtp",
    label: "Send Emails via SMTP",
    type: "select",
    options: [["1", "Enabled"], ["0", "Disabled"]],
  },
  {
    key: "smtp_debug",
    label: "SMTP Debug",
    type: "select",
    options: [["0", "Off"], ["1", "On (logs to server console)"]],
  },
  { key: "host", label: "SMTP Host", type: "text", placeholder: "mail.example.com" },
  { key: "username", label: "SMTP Username", type: "text", placeholder: "noreply@example.com" },
  { key: "password", label: "SMTP Password", type: "password" },
  {
    key: "secure",
    label: "SMTP Secure",
    type: "select",
    options: [["tls", "TLS (STARTTLS, port 587)"], ["ssl", "SSL (port 465)"], ["none", "None"]],
  },
  { key: "port", label: "SMTP Port", type: "number", placeholder: "587" },
  { key: "subject", label: "Email Subject", type: "text", required: true },
  { key: "mail_message", label: "Mail Message", type: "text", help: "Text shown above the enquiry details in the notification email." },
  { key: "thank_you_message", label: "Thank You Message", type: "text", help: "Saved for the visitor thank-you message." },
  { key: "bcc", label: "Email Bcc", type: "emailList", placeholder: "admin@example.com, admin2@example.com" },
  { key: "test_bcc", label: "Test Email Bcc", type: "emailList", placeholder: "admin@example.com" },
];

export const SEO_FIELDS = [
  {
    key: "facebook_verification",
    label: "Facebook Verification",
    type: "verification",
    placeholder: "a1b2c3d4e5f6g7e8",
    help: "Only the content value. A full <meta> tag also works.",
  },
  {
    key: "google_verification",
    label: "Google Verification",
    type: "verification",
    placeholder: "a1b2c3d4e5f6g7e8",
    help: "Only the content value. A full <meta> tag also works.",
  },
  {
    key: "bing_verification",
    label: "Bing Verification",
    type: "verification",
    placeholder: "a1b2c3d4e5f6g7e8",
    help: "Only the content value. A full <meta> tag also works.",
  },
  {
    key: "head_scripts",
    label: "Head (All Pages)",
    type: "textarea",
    wide: true,
    maxLength: 20000,
    placeholder: "<script>...</script>",
    help: "Added inside <head>. Allowed tags: script, style, noscript, meta, link, base.",
  },
  {
    key: "body_start",
    label: "Body Start",
    type: "textarea",
    wide: true,
    maxLength: 20000,
    placeholder: "<noscript>...</noscript>",
    help: "Added right after the opening <body> tag.",
  },
  {
    key: "body_end",
    label: "Body End",
    type: "textarea",
    wide: true,
    maxLength: 20000,
    placeholder: "<script>...</script>",
    help: "Added just before the closing </body> tag.",
  },
];

export const SETTING_TABS = [
  { id: "email", label: "Email Settings" },
  { id: "seo", label: "SEO & SMO Settings" },
];

const EMAIL_RE = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/;
const VERIFICATION_RE = /^[A-Za-z0-9_\-.=+/]{5,200}$/;

// Returns { values, errors }. Unknown keys are ignored.
export function validateSettings(fields, input) {
  const values = {};
  const errors = {};

  for (const f of fields) {
    let v = String(input?.[f.key] ?? "").trim();
    v = v.slice(0, f.maxLength || 2000);

    if (f.type === "password") {
      values[f.key] = v; // empty means "keep the saved one" (handled by the caller)
      continue;
    }

    if (f.type === "verification" && v) {
      // Accept a pasted <meta ... content="xyz"> as well as the bare value.
      const m = v.match(/content\s*=\s*["']([^"']+)["']/i);
      if (m) v = m[1].trim();
    }

    if (f.required && !v) {
      errors[f.key] = `${f.label} is required`;
    } else if (v) {
      if (f.type === "email" && !EMAIL_RE.test(v)) {
        errors[f.key] = "Enter a valid email address";
      } else if (f.type === "emailList") {
        const list = v.split(",").map((s) => s.trim()).filter(Boolean);
        if (!list.length || !list.every((e) => EMAIL_RE.test(e))) {
          errors[f.key] = "Enter valid email addresses separated by commas";
        }
        v = list.join(", ");
      } else if (f.type === "number" && !(/^\d+$/.test(v) && Number(v) > 0 && Number(v) < 65536)) {
        errors[f.key] = "Enter a valid port number";
      } else if (f.type === "select" && !f.options.some(([val]) => val === v)) {
        errors[f.key] = "Invalid option";
      } else if (f.type === "verification" && !VERIFICATION_RE.test(v)) {
        errors[f.key] = "Enter only the verification code (letters, numbers, - _ . =)";
      } else if (f.pattern && !f.pattern.test(v)) {
        errors[f.key] = f.patternMessage || "Invalid value";
      }
    }
    values[f.key] = v;
  }
  return { values, errors };
}

export const validateEmailSettings = (input) => validateSettings(EMAIL_FIELDS, input);
export const validateSeoSettings = (input) => validateSettings(SEO_FIELDS, input);
