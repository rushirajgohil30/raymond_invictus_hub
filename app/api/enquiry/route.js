import { NextResponse } from "next/server";
import { getDb, nextId } from "@/lib/db";
import { sendEnquiryEmail } from "@/lib/mail";

export const runtime = "nodejs";

const CONFIGS = ["3bhk", "4bhk", "duplex"];

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const email = String(body.email ?? "").trim();
  const configuration = String(body.configuration ?? "").trim();
  const visitDate = String(body.visitDate ?? "").trim();

  if (
    !name || name.length > 150 ||
    !/^[0-9+\-\s()]{7,30}$/.test(phone) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190 ||
    !CONFIGS.includes(configuration) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(visitDate)
  ) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  try {
    const db = await getDb();
    await db.collection("enquiries").insertOne({
      id: await nextId("enquiries"),
      name,
      phone,
      email,
      configuration,
      visit_date: visitDate,
      created_at: new Date(),
    });
    // Mail fail ho to bhi lead save rehti hai
    try {
      await sendEnquiryEmail({ name, phone, email, configuration, visitDate });
    } catch (mailErr) {
      console.error("Enquiry email failed:", mailErr);
    }
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (err) {
    console.error("Enquiry insert failed:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
