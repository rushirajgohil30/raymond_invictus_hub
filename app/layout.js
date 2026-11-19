import { Forum, Jost } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import { getSeoSettings } from "@/lib/settings";
import { parseHeadHtml } from "@/lib/head-html";

const fontDisplay = Forum({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
});

const fontBody = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-body",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://example.com";
const title = "Raymond Realty | Sea-Facing 3 & 4 BHK Residences, Mahim";
const description =
  "Sea-facing 3 & 4 BHK residences by Raymond Realty, set against uninterrupted views of the Mahim Sea, Mithi River and Mumbai skyline.";
const ogImage = "/seo/seo.jpg";

// Tracking / verification values saved in Admin > Settings > SEO & SMO.
// If the database is unreachable the site still renders, just without them.
async function loadSeo() {
  try {
    return await getSeoSettings();
  } catch (err) {
    console.error("Could not load SEO settings:", err);
    return null;
  }
}

const baseMetadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Raymond Realty",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: ogImage,
        alt: "Raymond Realty Mahim - Sea-Facing 3 & 4 BHK Residences",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [ogImage],
  },
};

export async function generateMetadata() {
  const seo = await loadSeo();
  if (!seo) return baseMetadata;

  const other = {};
  if (seo.facebook_verification) other["facebook-domain-verification"] = seo.facebook_verification;
  if (seo.bing_verification) other["msvalidate.01"] = seo.bing_verification;

  return {
    ...baseMetadata,
    verification: {
      ...(seo.google_verification ? { google: seo.google_verification } : {}),
      other,
    },
  };
}

function RawElements({ items }) {
  return items.map(({ tag: Tag, props, inner }, i) =>
    inner !== undefined ? (
      <Tag key={i} {...props} dangerouslySetInnerHTML={{ __html: inner }} />
    ) : (
      <Tag key={i} {...props} />
    )
  );
}

export default async function RootLayout({ children }) {
  // Tracking code is for the public site only, not the admin panel.
  const pathname = (await headers()).get("x-pathname") || "";
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const seo = isAdmin ? null : await loadSeo();

  const headItems = seo ? parseHeadHtml(seo.head_scripts) : [];

  return (
    <html lang="en" className={`${fontDisplay.variable} ${fontBody.variable}`} suppressHydrationWarning>
      <head>
        <RawElements items={headItems} />
      </head>
      <body>
        {seo?.body_start && (
          <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: seo.body_start }} />
        )}
        {children}
        {seo?.body_end && (
          <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: seo.body_end }} />
        )}
      </body>
    </html>
  );
}
