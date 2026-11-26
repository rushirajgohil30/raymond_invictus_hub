import { ensureIndexes, getDb } from "@/lib/db";
import { EMAIL_FIELDS, EMAIL_GROUP, SEO_FIELDS, SEO_GROUP } from "@/lib/settings-fields";

// Defaults used until the admin saves values (falls back to the old .env values).
function emailDefaults() {
  const e = process.env;
  return {
    sender_email: e.MAIL_FROM || e.SMTP_USER || "",
    sender_name: "Raymond Realty",
    mail_to: e.MAIL_TO || "",
    is_smtp: "1",
    smtp_debug: "0",
    host: e.SMTP_HOST || "",
    username: e.SMTP_USER || "",
    password: e.SMTP_PASS || "",
    secure: Number(e.SMTP_PORT) === 465 ? "ssl" : "tls",
    port: e.SMTP_PORT || "587",
    subject: "New Enquiry Received",
    mail_message: "A new enquiry has been submitted on the website.",
    thank_you_message: "Thank you for your enquiry. Our team will get back to you shortly.",
    bcc: "",
    test_bcc: "",
  };
}

async function readGroup(group) {
  const docs = await (await getDb())
    .collection("settings")
    .find({ setting_group: group })
    .toArray();
  return Object.fromEntries(docs.map((d) => [d.setting_key, d.setting_value ?? ""]));
}

// Saved values over defaults. Includes the password: server-side use only.
export async function getEmailSettings() {
  const defaults = emailDefaults();
  let saved = {};
  try {
    saved = await readGroup(EMAIL_GROUP);
  } catch (err) {
    console.error("Could not read settings collection:", err);
  }
  const out = {};
  for (const f of EMAIL_FIELDS) {
    out[f.key] = saved[f.key] !== undefined ? saved[f.key] : defaults[f.key] ?? "";
  }
  return out;
}

// Same as above but without the password, safe to send to the browser.
export async function getEmailSettingsForForm() {
  const { password, ...rest } = await getEmailSettings();
  return { ...rest, hasPassword: Boolean(password) };
}

async function saveGroup(group, values) {
  const entries = Object.entries(values);
  if (!entries.length) return;
  await ensureIndexes();
  const now = new Date();
  await (await getDb()).collection("settings").bulkWrite(
    entries.map(([key, value]) => ({
      updateOne: {
        filter: { setting_group: group, setting_key: key },
        update: { $set: { setting_value: value, updated_at: now } },
        upsert: true,
      },
    }))
  );
}

export const saveEmailSettings = (values) => saveGroup(EMAIL_GROUP, values);
export const saveSeoSettings = (values) => saveGroup(SEO_GROUP, values);

// Throws if the database is unreachable, so callers can decide how to degrade.
export async function getSeoSettings() {
  const saved = await readGroup(SEO_GROUP);
  const out = {};
  for (const f of SEO_FIELDS) out[f.key] = saved[f.key] ?? "";
  return out;
}
