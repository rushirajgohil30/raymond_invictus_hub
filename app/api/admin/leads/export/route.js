import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { buildLeadFilters, configLabel, findLeads } from "@/lib/leads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COLUMNS = [
  ["id", "ID"],
  ["name", "Name"],
  ["phone", "Mobile"],
  ["email", "Email"],
  ["configuration", "Configuration"],
  ["visit_date", "Preferred Visit Date"],
  ["created_at", "Submitted At"],
];

// Quote a CSV cell and neutralise spreadsheet formula injection (=, +, -, @, tab, CR).
function csvCell(value) {
  let s = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request) {
  // Defense in depth: middleware already blocks unauthenticated requests.
  if (!(await getSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const filter = buildLeadFilters({
    q: searchParams.get("q") || "",
    config: searchParams.get("config") || "",
  });

  try {
    const rows = await findLeads(filter);

    const lines = [COLUMNS.map(([, label]) => csvCell(label)).join(",")];
    for (const row of rows) {
      lines.push(
        COLUMNS.map(([key]) =>
          csvCell(key === "configuration" ? configLabel(row[key]) : row[key])
        ).join(",")
      );
    }

    // BOM so Excel opens UTF-8 correctly.
    const csv = "\uFEFF" + lines.join("\r\n") + "\r\n";
    const date = new Date().toISOString().slice(0, 10);

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="raymond-invictus-leads-${date}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Leads export failed:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
