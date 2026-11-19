import { requireAdmin } from "@/lib/auth";
import AdminNav from "./AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }) {
  const session = await requireAdmin();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          Raymond Invictus
          <small>Admin Panel</small>
        </div>

        <AdminNav />

        <div className="admin-sidebar__footer">
          <span>
            Signed in as <strong>{session.username}</strong>
          </span>
          <form action="/api/admin/logout" method="post">
            <button className="admin-btn admin-btn--ghost admin-btn--block" type="submit">
              Logout
            </button>
          </form>
        </div>
      </aside>

      <main className="admin-main">{children}</main>
    </div>
  );
}
