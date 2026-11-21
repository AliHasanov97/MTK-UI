import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { guideSlugs } from "@/app/[lang]/guides";
import { getArticlesForSitemap } from "@/app/[lang]/lib/api/articles";
import { routing } from "@/i18n/routing";

/**
 * Sitemap hər sorğuda qurulur: `APP_URL` Dokploy-da build zamanı deyil, runtime-da
 * verilir, statik prerender isə onu `localhost` kimi "dondurardı". URL siyahısı
 * kiçikdir, xəbərlər isə `getArticlesForSitemap`-da 1 saat keşlənir.
 *
 * Hər səhifə bütün dillərdə ayrıca URL kimi verilir və `alternates.languages`
 * ilə bir-birinə bağlanır (hreflang).
 */
export const dynamic = "force-dynamic";

const STATIC_PAGES: Array<{
  path: string;
  changeFrequency: "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/system", changeFrequency: "monthly", priority: 0.9 },
  { path: "/guides", changeFrequency: "monthly", priority: 0.8 },
  { path: "/news", changeFrequency: "daily", priority: 0.8 },
  { path: "/about", changeFrequency: "yearly", priority: 0.6 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.6 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.6 },
  { path: "/presentation", changeFrequency: "yearly", priority: 0.6 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
];

/** `/guides` → `/az/guides`; kök yol prefiksdən sonra boş qalır. */
function localized(path: string, locale: string) {
  return `${SITE_URL}/${locale}${path === "/" ? "" : path}`;
}

function languageAlternates(path: string) {
  const languages: Record<string, string> = {};
  for (const locale of routing.locales) {
    languages[locale] = localized(path, locale);
  }
  languages["x-default"] = localized(path, routing.defaultLocale);
  return { languages };
}

function entriesFor(
  path: string,
  lastModified: Date,
  changeFrequency: "daily" | "weekly" | "monthly" | "yearly",
  priority: number,
): MetadataRoute.Sitemap {
  return routing.locales.map((locale) => ({
    url: localized(path, locale),
    lastModified,
    changeFrequency,
    priority,
    alternates: languageAlternates(path),
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const articles = await getArticlesForSitemap();

  return [
    ...STATIC_PAGES.flatMap((page) =>
      entriesFor(page.path, now, page.changeFrequency, page.priority),
    ),
    ...guideSlugs.flatMap((slug) =>
      entriesFor(`/guides/${slug}`, now, "monthly", 0.7),
    ),
    ...articles.map((article) => {
      // Hər xəbər yalnız ÖZ dilində olan URL kimi verilir — digər dil üçün
      // həmin məqalə mövcud deyil (backend `lang` filtri 404 qaytarır).
      const language =
        article.language && (routing.locales as readonly string[]).includes(article.language)
          ? article.language
          : routing.defaultLocale;

      return {
        url: localized(`/news/${article.id}`, language),
        lastModified: new Date(article.publishedAt ?? article.createdAt),
        changeFrequency: "yearly" as const,
        priority: 0.6,
      };
    }),
  ];
}
