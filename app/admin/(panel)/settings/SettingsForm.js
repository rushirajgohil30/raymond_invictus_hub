"use client";

import { useEffect, useState } from "react";
import { EMAIL_FIELDS, SEO_FIELDS } from "@/lib/settings-fields";

// One form for every settings tab. Add a tab by adding an entry here and in settings-fields.js.
const FORMS = {
  email: { fields: EMAIL_FIELDS, endpoint: "/api/admin/settings/email", saved: "Email settings saved." },
  seo: { fields: SEO_FIELDS, endpoint: "/api/admin/settings/seo", saved: "SEO & SMO settings saved." },
};

export default function SettingsForm({ tab, initial }) {
  const { fields, endpoint, saved } = FORMS[tab];
  const [values, setValues] = useState(() => {
    const v = {};
    for (const f of fields) v[f.key] = f.type === "password" ? "" : initial[f.key] ?? "";
    return v;
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null); // { type: "ok" | "error", text }
  const [saving, setSaving] = useState(false);

  // Auto-hide the toast after a few seconds.
  useEffect(() => {
    if (!status) return;
    const t = setTimeout(() => setStatus(null), status.type === "ok" ? 3500 : 6000);
    return () => clearTimeout(t);
  }, [status]);

  const onChange = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    setErrors({});
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus({ type: "ok", text: saved });
        setValues((prev) => ({ ...prev, password: "" }));
      } else {
        setErrors(data.errors || {});
        setStatus({ type: "error", text: data.error || "Could not save settings." });
      }
    } catch {
      setStatus({ type: "error", text: "Network error. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-settings-form" onSubmit={onSubmit} noValidate>
      <div className="admin-settings-grid">
        {fields.map((f) => {
          const id = `${tab}-${f.key}`;
          const common = {
            id,
            name: f.key,
            value: values[f.key],
            onChange: onChange(f.key),
            "aria-invalid": errors[f.key] ? "true" : undefined,
            "aria-describedby": errors[f.key] || f.help ? `${id}-note` : undefined,
          };
          return (
            <div className={`admin-field${f.wide ? " admin-field--wide" : ""}`} key={f.key}>
              <label htmlFor={id}>
                {f.label}
                {f.required ? " *" : ""}
              </label>
              {f.type === "select" ? (
                <select {...common}>
                  {f.options.map(([val, text]) => (
                    <option key={val} value={val}>
                      {text}
                    </option>
                  ))}
                </select>
              ) : f.type === "textarea" ? (
                <textarea
                  {...common}
                  rows={8}
                  spellCheck={false}
                  placeholder={f.placeholder}
                  className="admin-code-input"
                />
              ) : (
                <input
                  {...common}
                  type={f.type === "password" ? "password" : f.type === "number" ? "number" : "text"}
                  autoComplete={f.type === "password" ? "new-password" : "off"}
                  placeholder={
                    f.type === "password" && initial.hasPassword
                      ? "Saved (leave blank to keep)"
                      : f.placeholder
                  }
                />
              )}
              {(errors[f.key] || f.help) && (
                <small id={`${id}-note`} className={errors[f.key] ? "admin-field__error" : "admin-field__help"}>
                  {errors[f.key] || f.help}
                </small>
              )}
            </div>
          );
        })}
      </div>

      {status && (
        <div
          className={`admin-toast${status.type === "ok" ? " admin-toast--ok" : ""}`}
          role={status.type === "ok" ? "status" : "alert"}
        >
          {status.text}
        </div>
      )}

      <div>
        <button className="admin-btn" type="submit" disabled={saving}>
          {saving ? "Saving..." : "Submit"}
        </button>
      </div>
    </form>
  );
}
