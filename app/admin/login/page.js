import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await getSession()) redirect("/admin/dashboard");

  return (
    <main className="admin-login">
      <div className="admin-login__card">
        <p className="admin-eyebrow">Raymond Invictus</p>
        <h1 className="admin-login__title">Admin Login</h1>
        <LoginForm />
      </div>
    </main>
  );
}
