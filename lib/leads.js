import { formatDate, formatDateTime, getDb } from "@/lib/db";

export const CONFIG_LABELS = {
  "3bhk": "3 BHK Residences",
  "4bhk": "4 BHK Residences",
  duplex: "Duplex / Penthouse",
};

export function configLabel(value) {
  return CONFIG_LABELS[value] || value;
}

function escapeRegex(term) {
  return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Build a Mongo filter from search filters.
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

function toLeadRow(doc) {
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

export async function findLeads(filter, { skip = 0, limit = 0 } = {}) {
  const db = await getDb();
  let cursor = db
    .collection("enquiries")
    .find(filter, { projection: { _id: 0 } })
    .sort({ created_at: -1, id: -1 })
    .skip(skip);
  if (limit) cursor = cursor.limit(limit);
  return (await cursor.toArray()).map(toLeadRow);
}

export async function getLeads({ q, config, page = 1, perPage = 25 }) {
  const filter = buildLeadFilters({ q, config });
  const db = await getDb();
  const total = await db.collection("enquiries").countDocuments(filter);

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, Number.parseInt(page, 10) || 1), totalPages);
  const rows = await findLeads(filter, { skip: (current - 1) * perPage, limit: perPage });

  return { rows, total, page: current, totalPages, perPage };
}

// Add `days` to a YYYY-MM-DD string without timezone issues.
function addDays(ymd, days) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Local-midnight Date for a YYYY-MM-DD string.
function startOf(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export async function getDashboardStats() {
  const col = (await getDb()).collection("enquiries");
  const todayDate = formatDate(new Date());
  const start30 = addDays(todayDate, -29);

  const [total, today, last7, upcomingVisits, byConfigRaw, recentDocs, last30Docs] =
    await Promise.all([
      col.countDocuments({}),
      col.countDocuments({ created_at: { $gte: startOf(todayDate) } }),
      col.countDocuments({ created_at: { $gte: startOf(addDays(todayDate, -6)) } }),
      col.countDocuments({ visit_date: { $gte: todayDate } }),
      col
        .aggregate([{ $group: { _id: "$configuration", count: { $sum: 1 } } }, { $sort: { count: -1 } }])
        .toArray(),
      col.find({}, { projection: { _id: 0 } }).sort({ created_at: -1, id: -1 }).limit(5).toArray(),
      col.find({ created_at: { $gte: startOf(start30) } }, { projection: { created_at: 1 } }).toArray(),
    ]);

  // Fill in all 30 days (including days with zero leads).
  const counts = new Map();
  for (const d of last30Docs) {
    const day = formatDate(d.created_at);
    counts.set(day, (counts.get(day) || 0) + 1);
  }
  const last30 = Array.from({ length: 30 }, (_, i) => {
    const day = addDays(start30, i);
    return { day, count: counts.get(day) || 0 };
  });

  return {
    total,
    today,
    last7,
    upcomingVisits,
    byConfig: byConfigRaw.map((r) => ({ configuration: r._id, count: r.count })),
    last30,
    recent: recentDocs.map(toLeadRow),
  };
}
