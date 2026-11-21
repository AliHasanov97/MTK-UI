import type { Metadata } from "next";
import { getCompanyName } from "./api/company";

/**
 * İctimai səhifələr üçün vahid metadata qurucusu.
 *
 * Niyə köməkçi: Next-də metadata **shallow** birləşir — səhifə `openGraph`
 * verdikdə kök layout-un `openGraph` obyekti tamamilə əvəz olunur, `title`
 * ilə `openGraph.title` isə ayrı sahələrdir. Ona görə hər səhifə tam
 * obyekt qaytarmalıdır (bax: SEO.md, §5.4).
 *
 * `title` səhifə başlığıdır — `<title>`-da kök şablon (`%s — <şirkət>`)
 * tətbiq olunur, OG/Twitter başlığı isə burada brendlə birlikdə qurulur.
 */
export const DEFAULT_OG_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "MTK idarəetmə sistemi — bütün işlər bir sistemdə",
};

type PageMetadataInput = {
  title: string;
  description: string;
  /** Dil prefiksi olmayan yol, məs. `/news`. Canonical `/${locale}${path}` kimi qurulur. */
  path: string;
  /** Cari dil (`az` | `ru`) — canonical və `hreflang` cütləri üçün. */
  locale: string;
  image?: { url: string; width?: number; height?: number; alt?: string };
  /** Verilərsə `og:type` "article" olur və tarix/müəllif əlavə edilir. */
  article?: { publishedTime?: string; authors?: string[] };
};

export async function pageMetadata({
  title,
  description,
  path,
  locale,
  image = DEFAULT_OG_IMAGE,
  article,
}: PageMetadataInput): Promise<Metadata> {
  const name = await getCompanyName();
  const fullTitle = `${title} — ${name}`;

  // Kök layout `alternates` vermir (bax: app/[lang]/page.tsx) — hər səhifə
  // öz canonical-ını və hreflang cütlərini buradan alır.
  const suffix = path === "/" ? "" : path;
  const canonical = `/${locale}${suffix}`;

  const base = {
    locale: locale === "ru" ? "ru_RU" : locale === "kk" ? "kk_KZ" : locale === "en" ? "en_US" : "az_AZ",
    siteName: name,
    url: canonical,
    title: fullTitle,
    description,
    images: [image],
  };

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        az: `/az${suffix}`,
        ru: `/ru${suffix}`,
        kk: `/kk${suffix}`,
        en: `/en${suffix}`,
        "x-default": `/az${suffix}`,
      },
    },
    openGraph: article
      ? { ...base, type: "article", ...article }
      : { ...base, type: "website" },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image.url],
    },
  };
}
