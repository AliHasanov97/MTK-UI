import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import "./globals.css";
import { routing } from "@/i18n/routing";
import { AuthProvider } from "./lib/auth/AuthContext";
import { keycloakConfig } from "./lib/auth/config";
import { getCompanyContactInfo, getCompanyName } from "./lib/api/company";
import { CompanyNameProvider } from "./components/CompanyName";
import { ConfirmProvider } from "./components/ConfirmDialog";
import { JsonLd } from "./components/JsonLd";
import { organizationSchema, websiteSchema } from "./lib/schema";
import { SITE_URL, siteTitle } from "@/lib/site";

// KEYCLOAK_URL (and the other Keycloak vars) are plain runtime env vars, not
// NEXT_PUBLIC_*, so they only hold the right value if this layout is
// rendered against the running container's environment. Without
// force-dynamic, Next prerenders RootLayout during `next build` — before
// Dokploy injects KEYCLOAK_URL — permanently baking in the config.ts
// fallback ("http://localhost:8080/") instead of https://auth.vahid.az.
export const dynamic = "force-dynamic";

/** `[lang]` seqmentinin bütün dəyərləri — statik generasiya olunan alt səhifələr üçün. */
export function generateStaticParams() {
  return routing.locales.map((lang) => ({ lang }));
}

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: requested } = await params;
  const lang = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const name = await getCompanyName();
  const t = await getTranslations({ locale: lang, namespace: "meta" });
  const title = siteTitle(name, lang);
  const description = t("description");

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: `%s — ${name}`,
    },
    description,
    applicationName: name,
    openGraph: {
      type: "website",
      locale: lang === "ru" ? "ru_RU" : lang === "kk" ? "kk_KZ" : lang === "en" ? "en_US" : "az_AZ",
      url: `/${lang}`,
      siteName: name,
      title,
      description,
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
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

export default async function RootLayout({ children, params }: LayoutProps) {
  const { lang } = await params;
  if (!hasLocale(routing.locales, lang)) notFound();

  // next-intl-ə cari dili bildirir (server komponentlərində `getTranslations()` üçün).
  setRequestLocale(lang);

  const [companyName, contact] = await Promise.all([getCompanyName(), getCompanyContactInfo()]);
  // CSP nonce-u `proxy.ts` yaradır; inline theme skripti yalnız bu nonce ilə icra olunur.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  // Tema cookie-dən serverdə oxunur və `<html data-theme>` kimi render olunur.
  // Niyə vacibdir: dil keçidi client-side naviqasiyadır və Next `<html>`-i yenidən
  // render edərkən imperativ qoyulmuş atributları silir — nəticədə tema itirdi.
  // React-in idarə etdiyi atribut isə hər naviqasiyada serverdən yenidən gəlir.
  const themeCookie = (await cookies()).get("theme")?.value;
  const theme = themeCookie === "dark" || themeCookie === "light" ? themeCookie : undefined;

  return (
    <html lang={lang} data-theme={theme} suppressHydrationWarning>
      <head>
        {/* Səhifə çəkilməmişdən əvvəl rejimi qurur (yanıb-sönmənin qarşısı üçün).
            Rejim "theme" cookie-si ilə Keycloak teması (auth.vahid.az) arasında paylaşılır:
            cookie üstündür (Keycloak-da dəyişdirilə bilər), yoxdursa localStorage, o da
            yoxdursa sistem rejimi. Həll olunan rejim HƏMİŞƏ cookie-yə yazılır ki, növbəti
            sorğuda server `<html data-theme>`-ni düzgün render etsin (dil keçidində tema
            itməsin). Panel yoxlaması dil prefiksini nəzərə alır: /az/panel. */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `try{var c=document.cookie.match(/(?:^|;\\s*)theme=(light|dark)(?:;|$)/),t=c?c[1]:localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t;var seg=location.pathname.split("/");if(seg[2]==="panel"||seg[2]==="panel-preview")document.documentElement.dataset.area="panel";try{localStorage.setItem("theme",t)}catch(e){}var h=location.hostname,d=/(^|\\.)vahid\\.az$/.test(h)?";domain=.vahid.az":"",s=location.protocol==="https:"?";secure":"";document.cookie="theme="+t+";path=/;max-age=31536000;samesite=lax"+s+d}catch(e){}`,
          }}
        />
      </head>
      <body>
        <JsonLd data={organizationSchema(companyName, contact)} />
        <JsonLd data={websiteSchema(companyName, lang)} />
        <NextIntlClientProvider locale={lang}>
          <CompanyNameProvider name={companyName}>
            <ConfirmProvider>
              <AuthProvider config={keycloakConfig}>{children}</AuthProvider>
            </ConfirmProvider>
          </CompanyNameProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
