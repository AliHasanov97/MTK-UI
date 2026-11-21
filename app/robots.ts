import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// `APP_URL` runtime-da verildiyi üçün statik prerender etmirik (əks halda
// sitemap URL-i build zamanı `localhost` ilə "donur").
export const dynamic = "force-dynamic";

/**
 * Panel, demo və auth səhifələri indekslənməməlidir. URL-lər dil prefiksi ilə
 * gəldiyi üçün nümunələr `*` ilə verilir (`/az/panel`, `/ru/panel`, ...).
 * `Disallow` botu saxlayır, `next.config.ts`-dəki `X-Robots-Tag` başlığı isə
 * artıq indekslənmiş URL-i indeksdən çıxarır — ikisi birlikdə lazımdır
 * (bax: SEO.md, §5.3).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/*/panel", "/*/panel-preview", "/*/auth", "/api"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
