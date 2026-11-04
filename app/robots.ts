import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/site";

// `APP_URL` runtime-da verildiyi üçün statik prerender etmirik (əks halda
// sitemap URL-i build zamanı `localhost` ilə "donur").
export const dynamic = "force-dynamic";

/**
 * Panel, demo və auth səhifələri indekslənməməlidir. `Disallow` botu saxlayır,
 * artıq indekslənmiş URL-ləri isə `next.config.ts`-dəki `X-Robots-Tag` başlığı
 * çıxarır — ikisi birlikdə lazımdır (bax: SEO.md, §5.3).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/panel", "/panel-preview", "/auth", "/api"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
