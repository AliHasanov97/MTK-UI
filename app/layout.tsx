import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { AuthProvider } from "./lib/auth/AuthContext";
import { keycloakConfig } from "./lib/auth/config";
import { getCompanyContactInfo, getCompanyName } from "./lib/api/company";
import { CompanyNameProvider } from "./components/CompanyName";
import { ConfirmProvider } from "./components/ConfirmDialog";
import { JsonLd } from "./components/JsonLd";
import { organizationSchema, websiteSchema } from "./lib/schema";
import { SITE_URL, siteTitle } from "./lib/site";

// KEYCLOAK_URL (and the other Keycloak vars) are plain runtime env vars, not
// NEXT_PUBLIC_*, so they only hold the right value if this layout is
// rendered against the running container's environment. Without
// force-dynamic, Next prerenders RootLayout during `next build` — before
// Dokploy injects KEYCLOAK_URL — permanently baking in the config.ts
// fallback ("http://localhost:8080/") instead of https://auth.vahid.az.
export const dynamic = "force-dynamic";

const SITE_DESCRIPTION =
  "Məhəllədəki binalar, mənzillər, kommunal hesablar, maliyyə, inventar və işçi heyəti üçün vahid idarəetmə sistemi.";

export async function generateMetadata(): Promise<Metadata> {
  const name = await getCompanyName();
  const title = siteTitle(name);

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: `%s — ${name}`,
    },
    description: SITE_DESCRIPTION,
    applicationName: name,
    openGraph: {
      type: "website",
      locale: "az_AZ",
      url: "/",
      siteName: name,
      title,
      description: SITE_DESCRIPTION,
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: SITE_DESCRIPTION,
    },
    robots: { index: true, follow: true },
    // Search Console / Bing təsdiqi env ilə verilir; dəyər yoxdursa teq çıxmır.
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
      ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
        ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
        : {}),
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1512" },
  ],
};


export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [companyName, contact] = await Promise.all([getCompanyName(), getCompanyContactInfo()]);
  // CSP nonce-u `proxy.ts` yaradır; inline theme skripti yalnız bu nonce ilə icra olunur.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="az" suppressHydrationWarning>
      <head>
        {/* Səhifə çəkilməmişdən əvvəl rejimi qurur (yanıb-sönmənin qarşısı üçün).
            Rejim "theme" cookie-si ilə Keycloak teması (auth.vahid.az) arasında paylaşılır: cookie üstündür
            (Keycloak-da dəyişdirilə bilər), yoxdursa localStorage, o da yoxdursa sistem rejimi. */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `try{var c=document.cookie.match(/(?:^|;\\s*)theme=(light|dark)(?:;|$)/),t=c?c[1]:localStorage.getItem("theme");if(t==="light"||t==="dark"){localStorage.setItem("theme",t);var h=location.hostname,d=/(^|\\.)vahid\\.az$/.test(h)?";domain=.vahid.az":"",s=location.protocol==="https:"?";secure":"";document.cookie="theme="+t+";path=/;max-age=31536000;samesite=lax"+s+d}else{t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t;if(location.pathname.indexOf("/panel")===0)document.documentElement.dataset.area="panel"}catch(e){}`,
          }}
        />
      </head>
      <body>
        <JsonLd data={organizationSchema(companyName, contact)} />
        <JsonLd data={websiteSchema(companyName)} />
        <CompanyNameProvider name={companyName}>
          <ConfirmProvider>
            <AuthProvider config={keycloakConfig}>{children}</AuthProvider>
          </ConfirmProvider>
        </CompanyNameProvider>
      </body>
    </html>
  );
}
