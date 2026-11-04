import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/site";
import { guides } from "./guides";
import { getArticlesForSitemap } from "./lib/api/articles";

/**
 * Sitemap hər sorğuda qurulur: `APP_URL` Dokploy-da build zamanı deyil, runtime-da
 * verilir, statik prerender isə onu `localhost` kimi "dondurardı". URL siyahısı
 * kiçikdir, xəbərlər isə `getArticlesForSitemap`-da 1 saat keşlənir.
 */
export const dynamic = "force-dynamic";

const STATIC_PAGES: Array<{
  path: string;
  changeFrequency: "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
}> = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/sistem", changeFrequency: "monthly", priority: 0.9 },
  { path: "/telimat", changeFrequency: "monthly", priority: 0.8 },
  { path: "/xeberler", changeFrequency: "daily", priority: 0.8 },
  { path: "/haqqimizda", changeFrequency: "yearly", priority: 0.6 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.6 },
  { path: "/elaqe", changeFrequency: "yearly", priority: 0.6 },
  { path: "/taqdimat", changeFrequency: "yearly", priority: 0.6 },
  { path: "/mexfilik", changeFrequency: "yearly", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const articles = await getArticlesForSitemap();

  return [
    ...STATIC_PAGES.map((page) => ({
      url: `${SITE_URL}${page.path}`,
      lastModified: now,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    })),
    ...guides.map((guide) => ({
      url: `${SITE_URL}/telimat/${guide.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...articles.map((article) => ({
      url: `${SITE_URL}/xeberler/${article.id}`,
      lastModified: new Date(article.publishedAt ?? article.createdAt),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
