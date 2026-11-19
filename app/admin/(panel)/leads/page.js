import Link from "next/link";
import { CONFIG_LABELS, configLabel, getLeads } from "@/lib/leads";

export const dynamic = "force-dynamic";

function pageHref(params, page) {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.config) qs.set("config", params.config);
  if (page > 1) qs.set("page", String(page));
  const s = qs.toString();
  return `/admin/leads${s ? `?${s}` : ""}`;
}

export default async function LeadsPage({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const config = typeof sp.config === "string" ? sp.config : "";
  const page = typeof sp.page === "string" ? sp.page : "1";

  const { rows, total, page: current, totalPages, perPage } = await getLeads({
    q,
    config,
    page,
  });

  const exportQs = new URLSearchParams();
  if (q) exportQs.set("q", q);
  if (config) exportQs.set("config", config);
  const exportHref = `/api/admin/leads/export${exportQs.toString() ? `?${exportQs}` : ""}`;

  const from = total === 0 ? 0 : (current - 1) * perPage + 1;
  const to = Math.min(current * perPage, total);
  const filtered = Boolean(q || config);

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Enquiries</p>
          <h1>Leads</h1>
        </div>
        <a className="admin-btn" href={exportHref}>
          Export CSV{filtered ? " (filtered)" : ""}
        </a>
      </div>

      <form className="admin-toolbar" method="get" role="search">
        <label htmlFor="leads-q" className="admin-sr-only">
          Search leads
        </label>
        <input
          id="leads-q"
          type="search"
          name="q"
          placeholder="Search name, mobile or email..."
          defaultValue={q}
        />
        <label htmlFor="leads-config" className="admin-sr-only">
          Filter by configuration
        </label>
        <select id="leads-config" name="config" defaultValue={config}>
          <option value="">All configurations</option>
          {Object.entries(CONFIG_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button className="admin-btn" type="submit">
          Search
        </button>
        {filtered && (
          <Link className="admin-btn admin-btn--ghost" href="/admin/leads">
            Clear
          </Link>
        )}
      </form>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Name</th>
              <th scope="col">Mobile</th>
              <th scope="col">Email</th>
              <th scope="col">Configuration</th>
              <th scope="col">Visit Date</th>
              <th scope="col">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "2rem" }}>
                  {filtered ? "No leads match your search." : "No leads yet."}
                </td>
              </tr>
            ) : (
              rows.map((lead) => (
                <tr key={lead.id}>
                  <td>{lead.id}</td>
                  <td>{lead.name}</td>
                  <td>
                    <a href={`tel:${lead.phone.replace(/[^0-9+]/g, "")}`}>{lead.phone}</a>
                  </td>
                  <td>
                    <a href={`mailto:${lead.email}`}>{lead.email}</a>
                  </td>
                  <td>{configLabel(lead.configuration)}</td>
                  <td>{lead.visit_date}</td>
                  <td>{lead.created_at}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <nav className="admin-pagination" aria-label="Pagination">
        <span>
          Showing {from}–{to} of {total}
        </span>
        <div className="admin-pagination__links">
          {current > 1 ? (
            <Link className="admin-btn admin-btn--ghost" href={pageHref({ q, config }, current - 1)}>
              ← Prev
            </Link>
          ) : (
            <span className="admin-btn admin-btn--ghost" aria-disabled="true">
              ← Prev
            </span>
          )}
          <span style={{ alignSelf: "center" }}>
            Page {current} of {totalPages}
          </span>
          {current < totalPages ? (
            <Link className="admin-btn admin-btn--ghost" href={pageHref({ q, config }, current + 1)}>
              Next →
            </Link>
          ) : (
            <span className="admin-btn admin-btn--ghost" aria-disabled="true">
              Next →
            </span>
          )}
        </div>
      </nav>
    </>
  );
}
