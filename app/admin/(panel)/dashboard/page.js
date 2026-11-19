import Link from "next/link";
import { configLabel, getDashboardStats } from "@/lib/leads";

export const dynamic = "force-dynamic";

function formatDay(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export default async function DashboardPage() {
  const stats = await getDashboardStats();
  const maxDaily = Math.max(1, ...stats.last30.map((d) => d.count));
  const maxConfig = Math.max(1, ...stats.byConfig.map((c) => c.count));

  const cards = [
    { label: "Total Leads", value: stats.total },
    { label: "Today", value: stats.today },
    { label: "Last 7 Days", value: stats.last7 },
    { label: "Upcoming Site Visits", value: stats.upcomingVisits },
  ];

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Overview</p>
          <h1>Dashboard</h1>
        </div>
        <a className="admin-btn" href="/api/admin/leads/export">
          Export CSV
        </a>
      </div>

      <section className="admin-stats" aria-label="Lead summary">
        {cards.map((card) => (
          <div className="admin-card" key={card.label}>
            <div className="admin-stat__label">{card.label}</div>
            <div className="admin-stat__value">{card.value}</div>
          </div>
        ))}
      </section>

      <div className="admin-grid-2">
        <section className="admin-card" aria-labelledby="chart-title">
          <h2 id="chart-title">Leads – Last 30 Days</h2>
          <div className="admin-chart" role="img" aria-label="Daily leads bar chart for the last 30 days">
            {stats.last30.map((d) => (
              <div
                key={d.day}
                className="admin-chart__bar"
                data-empty={d.count === 0}
                style={{ height: `${(d.count / maxDaily) * 100}%` }}
                title={`${formatDay(d.day)}: ${d.count} lead${d.count === 1 ? "" : "s"}`}
              />
            ))}
          </div>
          <div className="admin-chart__axis">
            <span>{formatDay(stats.last30[0].day)}</span>
            <span>{formatDay(stats.last30[stats.last30.length - 1].day)}</span>
          </div>
        </section>

        <section className="admin-card" aria-labelledby="config-title">
          <h2 id="config-title">By Configuration</h2>
          {stats.byConfig.length === 0 ? (
            <p className="admin-empty">No leads yet.</p>
          ) : (
            <div className="admin-bars">
              {stats.byConfig.map((c) => (
                <div className="admin-bars__row" key={c.configuration}>
                  <div className="admin-bars__meta">
                    <Link href={`/admin/leads?config=${encodeURIComponent(c.configuration)}`}>
                      {configLabel(c.configuration)}
                    </Link>
                    <strong>{c.count}</strong>
                  </div>
                  <div className="admin-bars__track">
                    <div
                      className="admin-bars__fill"
                      style={{ width: `${(c.count / maxConfig) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="admin-card" aria-labelledby="recent-title">
        <div className="admin-page-head" style={{ marginBottom: "1rem" }}>
          <h2 id="recent-title" style={{ marginBottom: 0 }}>
            Recent Leads
          </h2>
          <Link className="admin-btn admin-btn--ghost" href="/admin/leads">
            View all
          </Link>
        </div>

        {stats.recent.length === 0 ? (
          <p className="admin-empty">No leads yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Mobile</th>
                  <th scope="col">Configuration</th>
                  <th scope="col">Visit Date</th>
                  <th scope="col">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent.map((lead) => (
                  <tr key={lead.id}>
                    <td>{lead.name}</td>
                    <td>{lead.phone}</td>
                    <td>{configLabel(lead.configuration)}</td>
                    <td>{lead.visit_date}</td>
                    <td>{lead.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
