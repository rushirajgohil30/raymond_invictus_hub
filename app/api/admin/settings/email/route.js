import { NextResponse } from "next/server";
import { getEmailSettings, saveEmailSettings } from "@/lib/settings";
import { validateEmailSettings } from "@/lib/settings-fields";

export const runtime = "nodejs";

// /api/admin/* is already protected by middleware.js (admin session required).
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { values, errors } = validateEmailSettings(body);
  if (Object.keys(errors).length) {
    return NextResponse.json({ error: "Please fix the highlighted fields", errors }, { status: 400 });
  }

  try {
    // Blank password field = keep the saved password.
    if (!values.password) {
      const current = await getEmailSettings();
      values.password = current.password;
    }
    await saveEmailSettings(values);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Saving email settings failed:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
