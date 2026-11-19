import "./admin.css";

export const metadata = {
  title: "Admin | Raymond Invictus",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }) {
  return <div className="admin">{children}</div>;
}
