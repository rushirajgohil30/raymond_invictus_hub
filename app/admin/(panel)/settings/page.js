import Link from "next/link";
import { getEmailSettingsForForm, getSeoSettings } from "@/lib/settings";
import { SETTING_TABS } from "@/lib/settings-fields";
import SettingsForm from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }) {
  const sp = await searchParams;
  const tab = SETTING_TABS.some((t) => t.id === sp.tab) ? sp.tab : SETTING_TABS[0].id;
  const initial = tab === "email" ? await getEmailSettingsForForm() : await getSeoSettings();

  return (
    <>
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Configuration</p>
          <h1>Settings</h1>
        </div>
      </div>

      <nav className="admin-tabs" aria-label="Settings sections">
        {SETTING_TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/settings?tab=${t.id}`}
            aria-current={t.id === tab ? "page" : undefined}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <section className="admin-card">
        <h2>{SETTING_TABS.find((t) => t.id === tab).label}</h2>
        <SettingsForm key={tab} tab={tab} initial={initial} />
      </section>
    </>
  );
}
