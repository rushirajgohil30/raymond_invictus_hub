import { ensureIndexes, getDb } from "@/lib/db";

export const CONFIG_LABELS = {
  "3bhk": "3 BHK Residences",
  "4bhk": "4 BHK Residences",
  duplex: "Duplex / Penthouse",
};

export function configLabel(value) {
  return CONFIG_LABELS[value] || value;
}

// Dates are shown and grouped in this timezone (the project's business timezone).
const TZ = "Asia/Kolkata";

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function zonedParts(date) {
  const p = Object.fromEntries(
    partsFormatter.formatToParts(date).map((x) => [x.type, x.value])
  );
  return {
    ymd: `${p.year}-${p.month}-${p.day}`,
    hms: `${p.hour}:${p.minute}:${p.second}`,
  };
}

// "YYYY-MM-DD HH:mm:ss" in TZ, same format the MySQL version showed.
function formatDateTime(date) {
  const { ymd, hms } = zonedParts(new Date(date));
  return `${ymd} ${hms}`;
}

// Add `days` to a YYYY-MM-DD string without timezone issues.
function addDays(ymd, days) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Build a Mongo filter from search filters. User input is escaped and matched literally.
export function buildLeadFilters({ q = "", config = "" } = {}) {
  const filter = {};

  const term = String(q).trim().slice(0, 100);
  if (term) {
    const re = new RegExp(escapeRegex(term), "i");
    filter.$or = [{ name: re }, { phone: re }, { email: re }];
  }

  if (config && Object.hasOwn(CONFIG_LABELS, config)) {
    filter.configuration = config;
  }

  return filter;
}

// Shape a stored document like the old SQL row.
function toRow(doc) {
  return {
    id: doc.id,
    name: doc.name,
    phone: doc.phone,
    email: doc.email,
    configuration: doc.configuration,
    visit_date: doc.visit_date,
    created_at: formatDateTime(doc.created_at),
  };
}

// Sequential lead numbers (1, 2, 3...) via an atomic counter.
async function nextLeadId(db) {
  const res = await db
    .collection("counters")
    .findOneAndUpdate(
      { _id: "enquiries" },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: "after" }
    );
  return (res?.value ?? res).seq;
}

export async function createEnquiry({ name, phone, email, configuration, visitDate }) {
  await ensureIndexes();
  const db = await getDb();
  const id = await nextLeadId(db);
  await db.collection("enquiries").insertOne({
    id,
    name,
    phone,
    email,
    configuration,
    visit_date: visitDate,
    created_at: new Date(),
  });
  return id;
}

export async function getLeads({ q, config, page = 1, perPage = 25 }) {
  const filter = buildLeadFilters({ q, config });
  const col = (await getDb()).collection("enquiries");

  const total = await col.countDocuments(filter);

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, Number.parseInt(page, 10) || 1), totalPages);
  const skip = (current - 1) * perPage;

  const docs = await col
    .find(filter)
    .sort({ created_at: -1, id: -1 })
    .skip(skip)
    .limit(perPage)
    .toArray();

  return { rows: docs.map(toRow), total, page: current, totalPages, perPage };
}

// All matching leads (used by the CSV export).
export async function getAllLeads({ q, config }) {
  const filter = buildLeadFilters({ q, config });
  const docs = await (await getDb())
    .collection("enquiries")
    .find(filter)
    .sort({ created_at: -1, id: -1 })
    .toArray();
  return docs.map(toRow);
}

export async function getDashboardStats() {
  const col = (await getDb()).collection("enquiries");

  const todayDate = zonedParts(new Date()).ymd;
  const start30 = addDays(todayDate, -29);
  const start7 = addDays(todayDate, -6);

  // Only the created_at timestamps for the last 30 days are needed for day buckets.
  // Pull a little extra (1 day) so timezone edges are covered, then bucket in TZ.
  const since = new Date(`${addDays(start30, -1)}T00:00:00Z`);

  const [total, upcomingVisits, byConfigRaw, recentDocs, recentCreated] = await Promise.all([
    col.countDocuments({}),
    // visit_date is a YYYY-MM-DD string, so string comparison orders correctly.
    col.countDocuments({ visit_date: { $gte: todayDate } }),
    col
      .aggregate([
        { $group: { _id: "$configuration", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ])
      .toArray(),
    col.find({}).sort({ created_at: -1, id: -1 }).limit(5).toArray(),
    col
      .find({ created_at: { $gte: since } }, { projection: { created_at: 1, _id: 0 } })
      .toArray(),
  ]);

  const counts = new Map();
  for (const { created_at } of recentCreated) {
    const day = zonedParts(created_at).ymd;
    counts.set(day, (counts.get(day) || 0) + 1);
  }

  const last30 = Array.from({ length: 30 }, (_, i) => {
    const day = addDays(start30, i);
    return { day, count: counts.get(day) || 0 };
  });

  const today = counts.get(todayDate) || 0;
  const last7 = last30.filter((d) => d.day >= start7).reduce((n, d) => n + d.count, 0);

  return {
    total,
    today,
    last7,
    upcomingVisits,
    byConfig: byConfigRaw.map((r) => ({ configuration: r._id, count: r.count })),
    last30,
    recent: recentDocs.map(toRow),
  };
}
