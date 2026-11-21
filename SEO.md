# SEO auditi və optimallaşdırma planı

Bu sənəd `KOMPONENTLESDIRME.md`-nin yanında işləyir: orada **kod strukturu**, burada **ictimai saytın axtarış görünürlüyü** ölçülür. Bütün rəqəmlər repo-dakı koda əsaslanır (`next 16.3.6`, App Router, React 19.2.8). Canlı sayt üzərində Lighthouse/CrUX ölçməsi **aparılmayıb** — bunun üçün Mərhələ 0 var.

---

## 0. Xülasə

Sayt texniki cəhətdən təmiz qurulub (semantik `h1`, `lang="az"`, `font-display: swap`, `next/image` loqoda), lakin **axtarış motorları üçün demək olar heç nə elan edilmir**:

| # | Problem | Təsir |
| --- | --- | --- |
| 1 | `sitemap.xml` yoxdur | Yeni səhifələr (xüsusən 12 təlimat və xəbərlər) indeksə gec düşür |
| 2 | `robots.txt` yoxdur, `/panel/**` üçün `noindex` yoxdur | 60+ daxili panel səhifəsi crawler üçün açıqdır; zəif/duplike məzmun indekslənə bilər |
| 3 | `metadataBase` və `title.template` yoxdur | Başlıqlar brendsiz (`"Xəbərlər"`), şəkil/OG URL-ləri absolut deyil |
| 4 | Yalnız 1 səhifədə (`/taqdimat`) təsvir + OG var | Qalan 10 səhifə kök layout-un ümumi təsvirini miras alır → SERP-də fərqlənmir |
| 5 | Xəbər detalında `generateMetadata` yoxdur | Paylaşımda başlıq/şəkil çıxmır; ən dəyərli məzmun (xəbərlər) ən zəif optimallaşdırılıb |
| 6 | Canonical və `opengraph-image` yoxdur (JSON-LD yalnız `/taqdimat`-da) | Duplike siqnallar, zəngin nəticə (rich result) imkanı itir |

**Gözlənilən nəticə:** Mərhələ 1–3 (≈2–3 iş günü) saytın indeksləşmə sürətini və SERP görünüşünü ən çox dəyişən hissədir; Mərhələ 5 (performans) Core Web Vitals üçün lazımdır, lakin daha böyük refaktor tələb edir.

> **Vəziyyət (2026-11):** Mərhələ 1–3 artıq kodda tətbiq olunub — `robots.txt`, `sitemap.xml`, `metadataBase`, `title.template`, `X-Robots-Tag`, `themeColor`, hər ictimai səhifədə unikal təsvir/canonical/OG, xəbər detalında `generateMetadata`, `Organization`/`WebSite`/`BreadcrumbList`/`FAQPage`/`NewsArticle` JSON-LD. Təfərrüat və yoxlama nəticələri §9-da. Aşağıdaki cədvəl **audit anındaki** vəziyyəti əks etdirir.

---

## 1. Metodika

- `app/` ağacı, `app/layout.tsx`, `next.config.ts`, bütün ictimai `page.tsx` faylları və `components/` oxundu.
- Metadata, başlıq (`h1/h2`), şəkil/`alt`, canonical, OG, JSON-LD, `robots`, `sitemap` mövcudluğu skriptlə sayıldı.
- Next.js 16 sənədləri (`node_modules/next/dist/docs/01-app/...`) yoxlanıldı: `generate-metadata.md`, `sitemap.md`, `robots.md`, `opengraph-image.md`, `headers.md`.
- **Ölçülməyib:** real TTFB/LCP/CLS, Google indeks sayı, trafik, rəqib analizi. Bunlar Mərhələ 0-da ölçülür.

---

## 2. Ölçülmüş vəziyyət

### 2.1 İctimai marşrutlar

| Marşrut | Render | Metadata | Təsvir | Canonical | OG/Twitter | JSON-LD |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | dinamik (kök layout) | **yoxdur** | kökdən miras | yox | yox | yox |
| `/sistem` | statik | yalnız `title` | kökdən miras | yox | yox | yox |
| `/telimat` | statik | yalnız `title` | kökdən miras | yox | yox | yox |
| `/telimat/[modul]` ×12 | `generateStaticParams` + `force-dynamic` | `title` (şablon sətri) | kökdən miras | yox | yox | yox |
| `/xeberler` | `force-dynamic` | yalnız `title` | kökdən miras | yox | yox | yox |
| `/xeberler/[id]` | `force-dynamic` | **yoxdur** | kökdən miras | yox | yox | yox |
| `/haqqimizda` | statik | yalnız `title` | kökdən miras | yox | yox | yox |
| `/faq` | statik | yalnız `title` | kökdən miras | yox | yox | yox |
| `/elaqe` | statik | yalnız `title` | kökdən miras | yox | yox | yox |
| `/mexfilik` | statik | yalnız `title` | kökdən miras | yox | yox | yox |
| `/taqdimat` | statik | `title` + `description` | **var** | yox | **var** | `VideoObject` |
| `/panel-preview/dashboard` | statik | **yoxdur** | kökdən miras | yox | yox | yox |
| `/auth/callback` | statik | yoxdur | — | — | — | — |
| `/api/apk/latest` | route handler | — | — | — | — | — |

> `app/panel/layout.tsx` **client komponentdir** (`"use client"`), ona görə `metadata` ixrac edə bilmir. `/panel/**` altındakı 60+ səhifəyə `<meta name="robots">` əlavə etmək üçün layout-un server/client olaraq bölünməsi lazımdır — buna görə Mərhələ 1-də `robots.txt` + `X-Robots-Tag` başlığı seçilir (bax §5.3). Eyni məhdudiyyət `/panel-preview/dashboard` üçün də keçərlidir (`"use client"`).

### 2.2 Kök metadata (`app/layout.tsx`)

Mövcud olan: `title: "${name} İdarəetmə Sistemi"`, `description`, `dynamic = "force-dynamic"`, `<html lang="az">`.
**Yoxdur:** `metadataBase`, `title.template`, `alternates.canonical`, `openGraph`, `twitter`, `robots`, `icons`, `applicationName`, `verification`, `viewport`/`themeColor`.

Nəticə: `/xeberler` səhifəsinin `<title>`-i sadəcə `Xəbərlər`-dir — brend, domen və ya kontekst yoxdur.

### 2.3 Başlıqlar və şəkillər

- `h1`: hər ictimai səhifədə **tam 1** (`Hero` və ya `PageHero`). Yalnız `app/auth/callback/page.tsx`-də 2 ədəd (indekslənməməlidir).
- `h2`: bölmə başlıqları `SectionHead`/`PageHero` ilə düzgün iyerarxiyada.
- Breadcrumb: `PageHero` içində `<nav aria-label="Səhifə yolu">` var — **vizual**, struktur data yox.
- Loqo: `next/image`, `alt=""`, valideyn `<Link aria-label="... ana səhifə">` — düzgündür.
- Xəbər şəkilləri: `<img src={publicArticleFileUrl(id)} alt={file.fileName} loading="lazy">` — `alt` fayl adıdır (`IMG_2024.jpg`), məzmunu təsvir etmir; `width/height` yoxdur → CLS riski.
- BBCode `[img]`: `alt=""` (`app/components/BBCode.tsx`) — dekorativ sayıla bilər, amma məzmun şəkli üçün zəifdir.
- `/api` host-undan gələn şəkillər `next/image` ilə optimallaşdırılmır, çünki `next.config.ts`-də `images.remotePatterns` yoxdur.

### 2.4 Render və performans

- `app/layout.tsx` → `export const dynamic = "force-dynamic"`: **bütün sayt** hər sorğuda serverdə render olunur. Səbəb kodda izah olunub: Keycloak env-ləri build zamanı inline olunur (`app/lib/auth/config.ts` client tərəfdən import olunur).
- Nəticə: `/telimat/[modul]` üçün `generateStaticParams` faktiki olaraq **işə yaramır** (force-dynamic üstün gəlir); CDN/ISR keşi yoxdur.
- Hər render-də `getCompanyName()` + `getCompanyContactInfo()` (`app/lib/api/company.ts`) eyni endpoint-ə (`api/payments/companies/public`) `cache: "no-store"` və 3 saniyə timeout ilə müraciət edir; `Header` və `Footer` hər ikisi çağırır. Backend yavaşdırsa TTFB birbaşa artır.
- Şriftlər: lokal `@font-face` + `font-display: swap` ✓.
- `public/video/mtk-taqdimat.jpg` (1280×720) və `mtk-qisa-teqdimat.jpg` mövcuddur — OG şəkli kimi istifadə oluna bilər.

### 2.5 İndeksləmə idarəsi

- `app/sitemap.ts`, `app/robots.ts`, `app/manifest.ts`, `opengraph-image` — **heç biri yoxdur**.
- `next.config.ts` yalnız `output: "standalone"` saxlayır; `headers()` yoxdur.
- `X-Robots-Tag`, `noindex` və ya `robots` metadata heç yerdə yoxdur.
- `middleware.ts`/`proxy.ts` yoxdur.

### 2.6 Məzmun inventarı (SEO üçün xammal)

| Mənbə | Nə var | SEO-da istifadə |
| --- | --- | --- |
| `app/content.ts` | 8 modul: binalar, müqavilələr/borclar, tranzaksiyalar, hesabatlar, inventar, HR, müraciətlər, rollar/audit | `/sistem` təsviri, `SoftwareApplication` |
| `app/guides.ts` | 12 təlimat: `slug`, `title`, `summary`, `sections`, `tips`, `related` | `/telimat/[modul]` təsviri + sitemap + daxili linklər |
| `app/landingContent.ts` | `about`, `faqs` (7 sual-cavab), `compare`, `residentFeatures`, `security` | `FAQPage`, `Organization` təsviri, ana səhifə mətnləri |
| `app/video.ts` | `VIDEO_TITLE`, `VIDEO_DESCRIPTION`, `VIDEO_UPLOAD_DATE`, `VIDEO_DURATION_SECONDS`, poster | `VideoObject` |
| `app/lib/api/company.ts` | ad, e-poçt, telefon, ünvan, iş saatları | `Organization` / `contactPoint` |
| `app/lib/api/articles.ts` | `title`, `summary`, `content`, `publishedAt`, `createdByFullName` | `Article` + `generateMetadata` + sitemap |

---

## 3. Problemlər (prioritetlə)

### P1 — indeksləşməyə birbaşa təsir

**P1.1 `sitemap.xml` yoxdur.**
12 təlimat səhifəsi, xəbərlər və statik səhifələr yalnız daxili linklərlə tapılır. Xəbər detalı `force-dynamic` olduğu üçün crawler onu yalnız siyahıdan görür; köhnə xəbərlər siyahıdan düşdükcə itir.

**P1.2 `robots.txt` və `noindex` yoxdur.**
`/panel/**` (60+ səhifə), `/panel-preview/**`, `/auth/**`, `/api/**` crawler üçün açıqdır. Panel səhifələri autentifikasiya tələb etdiyi üçün bot boş/redirect məzmun görür — bu, "thin content" siqnalıdır və crawl büdcəsini yeyir.

**P1.3 `metadataBase` yoxdur.**
`openGraph.images` kimi relativ URL-lər build xətası verir və ya absolutlaşmır. `/taqdimat`-da `VIDEO_POSTER` (`"/video/mtk-taqdimat.jpg"`) relativ verilib — Next onu `metadataBase` olmadan düzgün absolutlaşdıra bilmir.

**P1.4 `title.template` yoxdur.**
Alt səhifələr brendsiz başlıq daşıyır: `Xəbərlər`, `Əlaqə`, `Haqqımızda`. SERP-də tanınma və CTR aşağı düşür.

**P1.5 Təsvir (description) yoxdur.**
Yalnız `/taqdimat` və kök layout-da var. Qalan səhifələr eyni ümumi təsviri miras alır → SERP-də 10 eyni snippet.

**P1.6 Canonical yoxdur.**
`?theme=`, `?page=`, `?search=` kimi parametrlər və `http/https`, `www/non-www` variantları üçün heç bir siqnal yoxdur.

**P1.7 Xəbər detalında metadata yoxdur.**
`app/xeberler/[id]/page.tsx` `generateMetadata` ixrac etmir: başlıq kök default-dur, OG yoxdur, `publishedAt`/müəllif itir.

### P2 — keyfiyyət və zəngin nəticələr

**P2.1 JSON-LD demək olar yoxdur.** ✅ **Həll olundu (Mərhələ 3).** Əvvəl yalnız `/taqdimat`-da `VideoObject` var idi. İndi hər səhifədə `Organization` + `WebSite`, breadcrumb olan səhifələrdə `BreadcrumbList`, `/faq`-da `FAQPage`, xəbər detalında `NewsArticle`.

**P2.2 OG şəkli yoxdur.** Paylaşımda şəkil çıxmır (yalnız `/taqdimat` istisna).

**P2.3 Xəbər detalında iç-içə `<main>`.** `SiteShell` `<main id="top">` render edir, səhifə isə içində yenidən `<main className="c-article-layout">` açır (`app/xeberler/[id]/page.tsx:50`). HTML spesifikasiyasına ziddir, a11y və crawler üçün səhv landmar-k strukturu yaradır.

**P2.4 `alt` mətnləri zəif.** Xəbər şəkillərində `alt={file.fileName}`; BBCode şəkillərində `alt=""`.

**P2.5 `force-dynamic` bütün saytı əhatə edir.** Statik səhifələr də hər sorğuda render olunur → TTFB, LCP və server yükü.

**P2.6 Şirkət məlumatı `no-store`.** Hər render-də backend sorğusu (3 s timeout), halbuki bu data ayda bir dəyişir.

**P2.7 Baxış sayğacı tələsi.** ✅ **Həll olundu (Mərhələ 2).** `getPublishedArticle()` hər GET-də backend-də baxış sayını artırır (`app/lib/api/articles.ts`). `generateMetadata` əlavə edildikdən sonra `cache()` sarğısı qoyuldu və ölçmə ilə təsdiqləndi: səhifə yükləməsi sayğacı yalnız 1 vahid artırır.

**P2.8 Breadcrumb struktur datası yoxdur.** ✅ **Həll olundu (Mərhələ 3).** `PageHero` vizual `crumbs` prop-undan `BreadcrumbList`-i avtomatik qurur; xəbər detalında ayrıca blok var.

### P3 — tamamlayıcı

- `manifest.ts` yoxdur (`theme_color`, ikonlar) — PWA/"Add to home screen" üçün.
- `viewport`/`themeColor` ixracı yoxdur (Next 16-da `themeColor` artıq `metadata` deyil, `viewport` obyektindədir).
- `not-found.tsx` 404 statusu qaytarır (yaxşıdır), amma `robots: { index: false }` açıq yazılmayıb.
- `FAQPage` zəngin nəticələri Google tərəfindən 2023-cü ildən yalnız dövlət/səhiyyə saytlarına göstərilir — struktur data yenə faydalıdır, lakin **ulduzlu nəticə gözləməyin**.
- Daxili linklərmə: təlimatlar arasında `related` var, lakin `/sistem` modul kartlarından təlimatlara keçid yoxdur.
- `hreflang` lazım deyil (tək dil: `az`).

---

## 4. Mərhələli plan

### Mərhələ 0 — Baza ölçmə (≈1 saat)

1. İstehsal URL-i təsdiqlə (bax §6 "Qərar tələb olunur").
2. `npx lighthouse https://<domen>/ --preset=desktop --view` və mobil variantı; nəticəni bu sənədə cədvəl kimi yaz.
3. Google Search Console + Bing Webmaster Tools-da mülkiyyət əlavə et (DNS və ya HTML teq).
4. `view-source:` ilə `<head>`-i yoxla, hazırkı vəziyyəti qeyd et.

**Qəbul:** §8-dəki KPI cədvəlində "əvvəl" sütunu doldurulub.

---

### Mərhələ 1 — Texniki təməl (≈1 gün)

**1.1 `app/lib/site.ts` — yeganə URL mənbəyi**

```ts
// app/lib/site.ts
export const SITE_URL = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

export const absoluteUrl = (path = "/") => new URL(path, `${SITE_URL}/`).toString();
```

`APP_URL` artıq auth redirect üçün istifadə olunur (`app/lib/auth/config.ts:12`) və istehsalda doğru domeni saxlayır — yeni env dəyişəni uydurmağa ehtiyac yoxdur.

**1.2 Kök layout metadata (`app/layout.tsx`)**

```ts
export async function generateMetadata(): Promise<Metadata> {
  const name = await getCompanyName();
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: siteTitle(name), // "Səfəroğlu — Mənzil-Tikinti Kooperativi İdarəetmə Sistemi"
      template: `%s — ${name}`,
    },
    description:
      "Binalar, mənzillər, borclar, maliyyə, inventar, HR və sakin müraciətləri — bir vahid idarəetmə sistemində. Şəffaf, dəqiq və hesabatlı.",
    applicationName: name,
    openGraph: {
      type: "website",
      locale: "az_AZ",
      siteName: name,
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: name }],
    },
    twitter: { card: "summary_large_image" },
    robots: { index: true, follow: true },
  };
}
```

> ⚠️ **Canonical-ı buraya yazma.** `alternates`, `openGraph`, `robots` Next-də **shallow** birləşir: kökdə `canonical: "/"` yazsaq, öz canonical-ını təyin etməyən bütün səhifələr ana səhifəni canonical göstərəcək — bu, alt səhifələri indeksdən çıxarır.

**1.3 `app/robots.ts`**

```ts
import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/site";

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
```

**1.4 `app/sitemap.ts`**

```ts
import type { MetadataRoute } from "next";
import { SITE_URL } from "./lib/site";
import { guides } from "./guides";
import { getArticlesForSitemap } from "./lib/api/articles";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const articles = await getArticlesForSitemap();

  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/sistem`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/telimat`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/xeberler`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/haqqimizda`, lastModified: now, changeFrequency: "yearly", priority: 0.6 },
    { url: `${SITE_URL}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/elaqe`, lastModified: now, changeFrequency: "yearly", priority: 0.6 },
    { url: `${SITE_URL}/taqdimat`, lastModified: now, changeFrequency: "yearly", priority: 0.6 },
    { url: `${SITE_URL}/mexfilik`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    ...guides.map((g) => ({
      url: `${SITE_URL}/telimat/${g.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...articles.map((a) => ({
      url: `${SITE_URL}/xeberler/${a.id}`,
      lastModified: new Date(a.publishedAt ?? a.createdAt),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
```

> **Niyə `revalidate` deyil, `force-dynamic`?** `APP_URL` Docker/Dokploy-da **runtime** verilir; statik prerender edilən sitemap build zamanı `localhost`-u "donduracaqdı". URL siyahısı kiçikdir, xəbərlər isə aşağıdakı funksiyada 1 saat keşlənir — yəni dinamik sitemap baha başa gəlmir. Eyni səbəbdən `app/robots.ts` də `force-dynamic`-dir.

Xəbərlər üçün `app/lib/api/articles.ts`-ə keşlənən variant lazımdır (mövcud `publicGet` `no-store`-dur və sitemap-ı hər sorğuda backend-ə bağlayardı):

```ts
export async function getArticlesForSitemap(limit = 200): Promise<ArticleListItem[]> {
  try {
    const res = await fetch(
      new URL(`api/communications/articles/latest?count=${limit}`, apiConfig.baseUrl),
      { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) },
    );
    if (!res.ok) return [];
    return ((await res.json()) as Envelope<ArticleListItem[]>).data ?? [];
  } catch {
    return [];
  }
}
```

> Backend-də "bütün yayımlanmışlar" səhifələməsi yoxdur (kodda qeyd olunub: yalnız `latest?count=`), ona görə sitemap son N xəbəri əhatə edir. Backend-ə `GET /articles/published?page=` əlavə olunana qədər bu məhdudiyyət qalır.

**1.5 `next.config.ts` — panel üçün `X-Robots-Tag`**

```ts
const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return [
      {
        source: "/panel/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/panel-preview/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/auth/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};
```

`robots.txt` botu **saxlayır**, başlıq isə artıq indekslənmiş URL-i **çıxarır** — ikisi birlikdə lazımdır.

**1.6 `viewport` / `themeColor`**

```ts
// app/layout.tsx
import type { Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f1a14", // brendin tünd fonu; dəqiq dəyər landing.css-dən götürülməlidir
};
```

**Qəbul:**
- `npx tsc --noEmit` → 0; `npm run build` → keçir.
- `curl -s https://<domen>/robots.txt` → `Disallow: /panel` və `Sitemap:` sətri var.
- `curl -s https://<domen>/sitemap.xml` → ən azı 20 `<url>` (9 statik + 12 təlimat + xəbərlər).
- `curl -sI https://<domen>/panel | findstr X-Robots-Tag` → `noindex`.
- `view-source:` → `<title>Xəbərlər — MTK</title>` (brend şablonu işləyir).

---

### Mərhələ 2 — Səhifə metadata-sı (≈1 gün)

**2.1 `app/lib/seo.ts` — təkrarı aradan qaldıran köməkçi**

```ts
import type { Metadata } from "next";
import { getCompanyName } from "./api/company";

export const DEFAULT_OG_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "MTK idarəetmə sistemi — bütün işlər bir sistemdə",
};

export async function pageMetadata({ title, description, path, image = DEFAULT_OG_IMAGE, article }: {
  title: string;
  description: string;
  path: string;
  image?: { url: string; width?: number; height?: number; alt?: string };
  /** Verilərsə `og:type` "article" olur və tarix/müəllif əlavə edilir. */
  article?: { publishedTime?: string; authors?: string[] };
}): Promise<Metadata> {
  const name = await getCompanyName(); // React `cache` — request daxilində bir sorğu
  const fullTitle = `${title} — ${name}`;
  const base = { locale: "az_AZ", siteName: name, url: path, title: fullTitle, description, images: [image] };

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: article ? { ...base, type: "article", ...article } : { ...base, type: "website" },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image.url] },
  };
}
```

Diqqət: `article` sahələri Next-də **`openGraph` obyektinin içinə düz** yazılır (`openGraph.publishedTime`), `openGraph.article` alt-obyekti kimi yox — yanlış forma `tsc` xətası verir.

`openGraph`/`twitter` hər çağırışda **tam** qaytarılır — shallow merge səbəbindən kök layout-dan miras qalan sahələrə arxalanmaq olmaz.

**2.2 Səhifə-səhifə mətnlər** (təklif; 50–60 simvol başlıq, 120–160 simvol təsvir)

| Fayl | `title` | `description` |
| --- | --- | --- |
| `app/page.tsx` | `title: { absolute: "MTK — Mənzil-Tikinti Kooperativi İdarəetmə Sistemi" }` | Binalar, mənzillər, borclar, maliyyə, inventar, HR və sakin müraciətləri — bir vahid sistemdə. |
| `app/sistem/page.tsx` | `Sistem haqqında` | 8 modul: binalar və mənzillər, müqavilələr, borclar, tranzaksiyalar, hesabatlar, inventar, HR, müraciətlər. |
| `app/telimat/page.tsx` | `İstifadə təlimatı` | 12 modul üzrə addım-addım təlimat: bina qeydiyyatı, borc hesablanması, ödənişlər, hesabatlar və HR. |
| `app/telimat/[modul]/page.tsx` | `${guide.title} — təlimat` | `guide.summary` (artıq mövcuddur — `app/guides.ts`) |
| `app/xeberler/page.tsx` | `Xəbərlər və elanlar` | Kooperativin son xəbərləri, elanları və rəsmi sənədləri. |
| `app/haqqimizda/page.tsx` | `Haqqımızda` | MTK-nın missiyası, dəyərləri və idarəetmə yanaşması. |
| `app/faq/page.tsx` | `Tez-tez verilən suallar` | Giriş, borc hesablanması, müraciətlər və hesabatlar haqqında qısa cavablar. |
| `app/elaqe/page.tsx` | `Əlaqə` | Ünvan, telefon, e-poçt və iş saatları — kooperativ idarəsi ilə əlaqə. |
| `app/mexfilik/page.tsx` | `Məxfilik və istifadə şərtləri` | Şəxsi məlumatların emalı, saxlama müddəti və istifadəçi hüquqları. |
| `app/taqdimat/page.tsx` | `Video təqdimat` | mövcud təsvir + `alternates.canonical: "/taqdimat"` |

**2.3 Xəbər detalı (`app/xeberler/[id]/page.tsx`)**

```ts
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await getPublishedArticle((await params).id);
  if (!article) return { title: "Xəbər tapılmadı", robots: { index: false } };

  const image = article.fileAttachments.find(
    (f) => f.isPublic && isImageAttachment(f),
  );

  return pageMetadata({
    title: article.title,
    description: article.summary?.slice(0, 155) || article.content.slice(0, 155),
    path: `/xeberler/${article.id}`,
    type: "article",
    article: {
      publishedTime: article.publishedAt ?? undefined,
      authors: article.createdByFullName ? [article.createdByFullName] : undefined,
    },
    image: image
      ? { url: publicArticleFileUrl(image.id), width: 1200, height: 630, alt: article.title }
      : undefined,
  });
}
```

**P2.7 həlli — baxış sayğacı.** `getPublishedArticle`-ı React `cache()` ilə sar:

```ts
import { cache } from "react";

export const getPublishedArticle = cache(async (id: string): Promise<Article | null> => {
  const article = await publicGet<Article>(`api/communications/articles/${id}`);
  return article && article.status === "Published" ? article : null;
});
```

`generateMetadata` və səhifə eyni request scope-da işlədiyi üçün `cache()` bir sorğuya düşür → baxış sayı bir dəfə artır. **Bunu şəbəkə loqu ilə təsdiqlə** (DevTools → Network, xəbər səhifəsi açılarkən `articles/{id}` sorğusu 1 olmalıdır). Əgər Next 16 davranışı buna imkan verməzsə, backend-ə `?trackView=false` parametri əlavə olunmalıdır — bu, UI repo-sundan kənar dəyişiklikdir.

**Qəbul:**
- `view-source:` hər səhifədə unikal `<title>`, `<meta name="description">`, `<link rel="canonical">` və `og:title/og:description/og:image` göstərir.
- Xəbər səhifəsində `og:image` real şəkil URL-idir (absolut, domenlə başlayır).

---

### Mərhələ 3 — Struktur data / JSON-LD (≈1 gün)

**3.1 `app/components/JsonLd.tsx`**

```tsx
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
```

**3.2 `Organization` + `WebSite` (kök layout)**

`getCompanyContactInfo()`-dan gələn data ilə:

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "<company name>",
  "url": "https://<domen>/",
  "logo": "https://<domen>/logo.png",
  "email": "<email>",
  "telephone": "<phone>",
  "address": { "@type": "PostalAddress", "streetAddress": "<address>", "addressCountry": "AZ" },
  "contactPoint": [{ "@type": "ContactPoint", "contactType": "customer support", "email": "<email>", "availableLanguage": ["az"] }]
}
```

```json
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "<company name>",
  "url": "https://<domen>/",
  "inLanguage": "az"
}
```

> `telephone` və `streetAddress` backend-də boşdursa (`"Əlavə olunacaq"` fallback-ı), həmin sahələri **çıxar** — yanlış məlumat verməkdənsə buraxmamaq yaxşıdır. Bu, əməliyyat qərarıdır: `CompanyProfileView`-də ünvan/telefon doldurulmalıdır.

**3.3 `BreadcrumbList`** — `PageHero`-ya `jsonLd` qatmaqla və ya hər səhifədə:

```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Ana səhifə", "item": "https://<domen>/" },
    { "@type": "ListItem", "position": 2, "name": "Xəbərlər", "item": "https://<domen>/xeberler" }
  ]
}
```

`PageHero` bu məlumatı artıq `crumbs` prop-u ilə alır — komponentin içində avtomatik qurmaq ən az təkrarla həlldir (hər səhifəyə əl ilə yazmaq lazım deyil).

**3.4 `FAQPage`** — `app/landingContent.ts`-dəki `faqs` massivi birbaşa mənbədir (`/faq` və ana səhifə `#faq`).

**3.5 `Article`** — xəbər detalında: `headline`, `description`, `datePublished`, `dateModified`, `author.name`, `image`, `publisher`.

**3.6 `VideoObject`** — `/taqdimat`-da **artıq var** (`app/taqdimat/page.tsx:49`, `VideoObject` JSON-LD). Yalnız `publisher.name` hardcoded `"MTK"`-dır — şirkət adı dinamikdir, ona görə `getCompanyName()` ilə əvəz olunması tövsiyə edilir. Digər səhifələrdə bu tip lazım deyil.

**3.7 `SoftwareApplication`** (opsional, `/sistem`): `applicationCategory: "BusinessApplication"`, `operatingSystem: "Web"`.

**Qəbul:**
- Google Rich Results Test: `Organization`, `BreadcrumbList`, `FAQPage`, `Article`, `VideoObject` — xətasız.
- `FAQPage` üçün "ulduzlu nəticə" **gözlənmir** (Google məhdudiyyəti) — yalnız struktur siqnal.

---

### Mərhələ 4 — Semantik HTML və daxili linklər (≈0.5 gün)

> ✅ **Tətbiq olundu** — bax §9.

1. **İç-içə `<main>` düzəlişi** — `app/xeberler/[id]/page.tsx:50`: `<main className="c-article-layout">` → `<div className="c-article-layout">`. `SiteShell` artıq `<main id="top">` verir.
2. **`alt` mətnləri** — xəbər şəkillərində `alt={article.title}` (və ya `alt=""` + `figcaption`, çünki `figcaption` artıq fayl adını göstərir). `file.fileName` məzmunu təsvir etmir.
3. **Şəkil ölçüləri** — `<img>`-ə `width`/`height` (və ya `aspect-ratio` CSS) → CLS.
4. **Daxili linklərmə** — `/sistem` modul kartlarını `guides[].slug` ilə `/telimat/<slug>`-a bağla; xəbər detalının sonuna "Digər xəbərlər" bloku (2–3 link).
5. **`/auth/callback`** — 2 `<h1>` var; səhifə `noindex` olacaq, lakin birini `<h2>`-yə çevirmək a11y baxımından düzgündür.

**Qəbul:** HTML validator (validator.w3.org) → "nested main" xətası yox; Lighthouse a11y ≥ 95.

---

### Mərhələ 5 — Performans / Core Web Vitals (≈1–2 gün)

> ⚠️ **Qismən tətbiq olundu** — 5.1 və 5.4 hazırdır; 5.2 (`force-dynamic`) və 5.3 (şəkil proxy-si) açıqdır. Bax §9.

**5.1 Şirkət məlumatını keşlə** (`app/lib/api/company.ts`)

```ts
const res = await fetch(new URL("api/payments/companies/public", apiConfig.baseUrl), {
  next: { revalidate: 300 },
  signal: AbortSignal.timeout(3000),
});
```

`force-dynamic` olsa da **data cache** işləyir: hər render-də backend sorğusu getmir. Backend 5 dəqiqəlik köhnə məlumat göstərsə, bu, qəbul edilə bilən güzəştdir.

**5.2 `force-dynamic`-i daraltmaq (əsas qazanc, böyük risk)**

Kök layout-dakı `force-dynamic` yalnız `app/lib/auth/config.ts`-in client tərəfdə env oxuması səbəbindən var. İki yol:

| Variant | Nə edilir | Nəticə | Risk |
| --- | --- | --- | --- |
| A (kiçik) | Heç nə; yalnız 5.1 | TTFB bir qədər yaxşılaşır | Aşağı |
| B (orta) | Keycloak konfiqurasiyasını runtime-da `fetch("/api/config")` ilə ver | `force-dynamic` kökdən götürülə bilər, statik səhifələr ISR/CDN-ə düşür | Auth axınına toxunur — ayrıca test tələb edir |
| C (böyük) | B + `export const revalidate` hər ictimai səhifədə | Ən yaxşı TTFB | Ən çox dəyişiklik |

Tövsiyə: **əvvəlcə A**, sonra ayrıca tapşırıq kimi B. SEO baxımından B-nin qazancı ölçülməlidir — əgər TTFB onsuz da < 200 ms-dirsə, riskə dəyməz.

**5.3 Xəbər şəkilləri**

- Ən sadə: `<img>` + `width`/`height` + `loading="lazy"` + `decoding="async"`.
- Daha yaxşı: `next.config.ts`-də `images.remotePatterns` (API host-u **build zamanı** məlum olmalıdır — `NEXT_PUBLIC_API_URL` build-də verilir) + `next/image`. `standalone` output-da remote pattern build-time konfiqurasiyadır, runtime-da dəyişmir; buna görə yalnız host sabitdirsə seçin.

**5.4 OG şəkli (1200×630)** — ✅ **hazırdır:** `public/og-image.jpg`

Brend üçün xüsusi 1200×630 şəkil `sharp` ilə SVG-dən render olundu (tünd fon, terracotta aksent, "Bütün işlər bir sistemdə." başlığı, modul sətri, domen). `public/`-də saxlanılır ki, URL sabit olsun (`/og-image.jpg`) və `metadataBase` ilə bütün səhifələrdə istifadə olunsun. `opengraph-image` fayl konvensiyasından qəsdən istifadə edilmir: o, hashed URL verir və `pageMetadata()` ilə idarə olunan səhifə-səhifə şəkillərlə toqquşur.

> Şəkildə "MTK idarəetmə sistemi" yazılıb (məhsul brendi). Şirkət adı ilə əvəz etmək lazımdırsa, `public/og-image.jpg` yenidən render olunmalıdır.

**Qəbul:** Lighthouse mobil: Performance ≥ 85, SEO = 100, Best Practices ≥ 95; LCP < 2.5 s, CLS < 0.1 (ölçmə real şəbəkədə).

---

### Mərhələ 6 — Monitorinq (davamlı)

1. GSC-də `sitemap.xml`-i göndər; "Pages" hesabatında `Excluded by noindex` altında `/panel/*` görünməlidir.
2. `verification` metadata-sı:

```ts
verification: {
  google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_VERIFICATION ?? "" },
},
```

3. Aylıq yoxlama: indekslənmiş səhifə sayı, 404-lar, Core Web Vitals (CrUX), ən çox baxılan xəbərlər.
4. Hər yeni səhifə üçün "SEO yoxlama siyahısı" (§7) tətbiq olunur.

---

## 5. Texniki qərarlar və risklər

### 5.1 `metadataBase` üçün mənbə: `APP_URL`

**Təsdiqlənmiş istehsal ünvanı: `https://mtk.vahid.az`** (istifadəçi tərəfindən verildi, 2026-11).

`APP_URL` artıq istehsalda saytın domenini saxlayır (`app/lib/auth/config.ts`), `NEXT_PUBLIC_SITE_URL` kimi yeni dəyişən uydurmaq artıqlıqdır. `app/lib/site.ts`-də default də `https://mtk.vahid.az`-dır ki, env unudulsa belə canonical/OG URL-ləri `localhost`-a düşməsin. **Şərt:** Dokploy/Docker mühitində `APP_URL=https://mtk.vahid.az/` olmalıdır — yoxla:

```powershell
docker exec <container> printenv APP_URL
```

`https://` və domen olmadan buraxılsa, canonical, sitemap, `robots.txt`-dəki `Host`/`Sitemap` və bütün OG URL-ləri səhv olacaq.

### 5.2 `getPublishedArticle` və baxış sayğacı

Xəbər detalında `generateMetadata` **iki** API sorğusu yarada bilər və hər biri backend-də `viewCount`-u artırır. `cache()` sarğısı bunu bir sorğuya endirir. **Tətbiq olunub və ölçülüb:** bir API oxunuşu `+1` verir; səhifə yükləməsi də yalnız `+1` verdi (əvvəl 77 → səhifə → 79, burada 79-un özü də bir oxunuşdur). Yəni `generateMetadata` ikiqat saymır.

### 5.3 `noindex` strategiyası

| Üsul | Nə edir | Nə vaxt |
| --- | --- | --- |
| `robots.txt` `Disallow` | Crawler-i saxlayır, amma artıq indekslənmiş URL-i **silmir** | Həmişə |
| `X-Robots-Tag: noindex` | İndeksdən çıxarır, crawl-a icazə verir | Panel/preview/auth üçün əsas üsul |
| `<meta name="robots">` | Yalnız server layout-dan verilə bilər | Client layout səbəbindən `/panel`-də mümkün deyil |

Buna görə `next.config.ts` `headers()` seçimi məcburidir.

### 5.4 `openGraph`/`alternates` shallow merge

Kök layout-da `openGraph` və ya `alternates` verib, alt səhifələrdə "bircə sahəni" dəyişmək **işləmir** — uşaq seqment bütün obyekti əvəz edir. Ona görə `pageMetadata()` köməkçisi hər dəfə tam obyekt qaytarır.

### 5.5 Dil

Sayt tək dillidir (`az`). `hreflang`, `alternates.languages` **lazım deyil**; əlavə etmək yalnız səhv siqnal verər.

### 5.6 Xəbər sitemap-ının həddi

Backend-də bütün yayımlanmış xəbərlərin səhifələmə endpoint-i yoxdur. Sitemap `latest?count=200` ilə məhdudlaşır. 200-dən çox xəbər toplandıqda ya backend endpoint-i, ya da "arxiv" səhifələri (səhifələmə) lazımdır — əks halda köhnə xəbərlər yalnız daxili linklərlə tapılacaq.

### 5.7 Nəyi **etməməli**

- Kök layout-da `alternates.canonical` yazmaq (bütün səhifələri ana səhifəyə canonical edər).
- `robots.txt`-də `Disallow: /_next/` və ya CSS/JS bloklamaq (Google render edə bilməz).
- `noindex` + `canonical`-ı eyni səhifədə ziddiyyətli işlətmək.
- `force-dynamic`-i auth axınını test etmədən silmək.
- Mövcud olmayan məlumatı (telefon, ünvan) JSON-LD-yə yazmaq.

### 5.8 Xəbər şəkillərinin OG URL-i

`publicArticleFileUrl()` şəkli backend host-undan verir (`NEXT_PUBLIC_API_URL`), yəni OG URL-i saytın domenində deyil. İki nəticə:

- İstehsalda `NEXT_PUBLIC_API_URL` **public** host olmalıdır (məs. `https://mtk.vahid.az/api` və ya ayrı public API domeni), əks halda Facebook/Telegram/LinkedIn şəkli yükləyə bilməyəcək. Lokal testdə `http://localhost:5000/...` görünməsi normaldır.
- Daha etibarlı həll (Mərhələ 5): `app/api/article-image/[id]/route.ts` — backend-dən blob-u çəkib same-origin, keşlənən cavab qaytarır; OG URL-i də, `<img src>` də sayt domenində olur.

---

## 6. Qərar tələb olunur

| # | Sual | Vəziyyət |
| --- | --- | --- |
| 1 | İstehsal domeni | ✅ **`https://mtk.vahid.az`** (təsdiqləndi) |
| 2 | `APP_URL` istehsalda bu domenə bərabərdirmi? | ⏳ yoxlanmalı (`docker exec <container> printenv APP_URL`) |
| 3 | `/panel-preview/dashboard` indekslənməlidir, yoxsa `noindex`? | ✅ hazırda `noindex` (Mərhələ 1); satış aləti kimi indekslənməsi istənilirsə geri qaytarılır |
| 4 | `Organization` üçün telefon və ünvan varmı? | ⏳ backend `CompanyProfileView`-dən asılıdır |
| 5 | Xəbər baxış sayğacı biznes üçün kritikdirmi? | ⏳ Mərhələ 2-də `cache()` ilə həll olunur, sonra ölçülür |
| 6 | Brend adı SERP-də necə görünməlidir? | ℹ️ Hazırda "Səfəroğlu — Mənzil-Tikinti Kooperativi İdarəetmə Sistemi"; qısaltmaq istənilsə `app/lib/site.ts` → `siteTitle()` |

---

## 7. SEO yoxlama siyahısı (hər yeni səhifə üçün)

- [ ] `export const metadata` və ya `generateMetadata` var
- [ ] `title` 50–60 simvol, `%s — <brend>` şablonuna uyğun
- [ ] `description` 120–160 simvol, unikal
- [ ] `alternates.canonical` verilib (absolut və ya `/path`)
- [ ] `openGraph` tam obyekt kimi verilib (`pageMetadata()` ilə)
- [ ] Səhifədə **bir** `<h1>`, iyerarxik `<h2>/<h3>`
- [ ] Bütün məzmun şəkillərində mənalı `alt` və ölçü (`width`/`height`)
- [ ] İctimai səhifədirsə `app/sitemap.ts`-ə əlavə olunub
- [ ] Daxili səhifədirsə (panel/auth/api) `robots.txt` + `X-Robots-Tag`
- [ ] Məzmun tipinə uyğun JSON-LD (Article / FAQPage / BreadcrumbList)
- [ ] Səhifə ən azı bir daxili linklə bağlanıb (orphan deyil)

---

## 8. KPI və gözlənilən təsir

| KPI | Audit anında | Mərhələ 1–3 sonrası hədəf | Ölçmə |
| --- | --- | --- | --- |
| İndekslənmiş ictimai səhifə | bilinmir (≈0–5) | 21 + xəbərlər (9 statik + 12 təlimat + xəbər detalları) | GSC "Pages" |
| `<title>` brendli | 1/11 | 11/11 (**Mərhələ 1-də 11/11**) | `view-source` |
| Unikal `description` | 1/11 | 11/11 (**Mərhələ 2-də 11/11**) | `view-source` |
| Canonical | 0/11 | 11/11 (**Mərhələ 2-də 11/11**) | `view-source` |
| OG şəkli olan səhifə | 1/11 | 11/11 (**Mərhələ 1–2: 11/11**; **Mərhələ 5: brend 1200×630 şəkil**) | `view-source`, LinkedIn Post Inspector |
| JSON-LD bloku | 1 səhifə | ən azı 5 tip, bütün ictimai səhifələrdə (**Mərhələ 3-də: Organization + WebSite hər səhifədə, Breadcrumb 8+ səhifədə, FAQPage, NewsArticle, VideoObject**) | Rich Results Test |
| Lighthouse SEO (mobil) | ölçülməyib | 100 | Lighthouse |
| LCP (mobil, real) | ölçülməyib | < 2.5 s | CrUX / PageSpeed Insights |
| TTFB | ölçülməyib | < 0.8 s | `curl -w "%{time_starttransfer}"` |

---

## 9. Mərhələ jurnalı

> Bu bölmə hər mərhələdən sonra `KOMPONENTLESDIRME.md` §7 formatında yenilənir.

- [ ] Mərhələ 0 — baza ölçmə (canlı domen üzərində; hələ aparılmayıb)
- [x] Mərhələ 1 — texniki təməl (**tətbiq olundu**, `main`-ə commit gözləyir):
  - `app/lib/site.ts` — `SITE_URL` (`APP_URL`-dən, default `https://mtk.vahid.az`), `absoluteUrl()`, `siteTitle()` (şirkət adı artıq "kooperativ" sözünü ehtiva edirsə təkrar etmir).
  - `app/layout.tsx` — `metadataBase`, `title.default` + `title.template` (`%s — <şirkət>`), `applicationName`, `openGraph` (sayt adı, lokal `az_AZ`, 1280×720 müvəqqəti OG şəkli), `twitter`, `robots`, `export const viewport` (işıq/tünd `themeColor`).
  - `app/page.tsx` — yalnız `alternates.canonical: "/"` (canonical kök layout-da **verilmir** — bax §5.4).
  - `app/robots.ts` — `/panel`, `/panel-preview`, `/auth`, `/api` disallow + `Sitemap`/`Host`. `force-dynamic` (runtime `APP_URL`).
  - `app/sitemap.ts` — 9 statik + 12 təlimat + xəbərlər (son 200); `force-dynamic`, xəbər siyahısı 1 saat keşlənir.
  - `app/lib/api/articles.ts` — `getArticlesForSitemap()` (`revalidate: 3600`, backend düşsə boş massiv).
  - `next.config.ts` — `headers()` ilə `/panel/:path*`, `/panel-preview/:path*`, `/auth/:path*` üçün `X-Robots-Tag: noindex, nofollow`.
  - **Yoxlama:** `npx tsc --noEmit` → 0; `npm run build` → `✓ Compiled successfully`; `next.config.ts` yükləndi. `next start` ilə:
    - `/robots.txt` → 4 `Disallow` + `Host` + `Sitemap` düzgün;
    - `/sitemap.xml` → **22 `<loc>`** (9 statik + 12 təlimat + 1 mövcud xəbər), hamısı `https://mtk.vahid.az/...`;
    - `HEAD /panel` → `X-Robots-Tag: noindex, nofollow`, status 200;
    - `/` → `<title>Səfəroğlu — Mənzil-Tikinti Kooperativi İdarəetmə Sistemi</title>`, `canonical`, `og:*`, `theme-color` (2 media) yerində;
    - `/xeberler` → `<title>Xəbərlər — Səfəroğlu</title>` (şablon işləyir);
    - `/taqdimat` → `og:image` artıq absolut (`https://mtk.vahid.az/video/...`).
  - **Qeyd:** alt səhifələrdə `og:title`, `og:description` hələ kök layout-dan gəlir (Next-də `title` və `openGraph` ayrı sahələrdir) — **Mərhələ 2-də düzəldildi**.
- [x] Mərhələ 2 — səhifə metadata-sı (**tətbiq olundu**):
  - `app/lib/seo.ts` *(yeni)* — `pageMetadata({ title, description, path, image?, article? })`: canonical + tam `openGraph` (siteName, `az_AZ`, url, şəkil) + `twitter` bir yerdə. `title` səhifə başlığıdır (kök şablon tətbiq olunur), OG/Twitter başlığı isə `<title> — <şirkət>` kimi qurulur.
  - `app/sistem`, `app/telimat`, `app/haqqimizda`, `app/faq`, `app/mexfilik`, `app/xeberler` — `export const metadata` → `generateMetadata()` + unikal təsvir + canonical.
  - `app/elaqe` — təsvir backend-dən gələn telefon/e-poçt/ünvan ilə dinamik qurulur (telefon yoxdursa ümumi mətnə düşür).
  - `app/telimat/[modul]` — təsvir `guide.summary`-dən, canonical `/telimat/<slug>`; mövcud olmayan modul üçün `robots.index = false`.
  - `app/xeberler/[id]` — **yeni `generateMetadata`**: `title`, `summary` (boşdursa BBCode-dan təmizlənmiş mətn), canonical, `og:type=article` + `article:published_time` / `article:author`, OG şəkli public şəkil əlavəsindən.
  - `app/taqdimat` — canonical + `og:url`; başlıq `"Video təqdimat"`-a qısaldıldı (şablon brendi əlavə edir).
  - `app/lib/api/articles.ts` — `getPublishedArticle` `cache()` ilə sarındı: `generateMetadata` + səhifə eyni request-də **bir** backend sorğusu edir.
  - **Yoxlama:** `npx tsc --noEmit` → 0; `npx eslint` (dəyişən fayllar) → 0; `npm run build` → `✓ Compiled successfully`.
    - 10 səhifənin `<head>`-i `next start` ilə yoxlanıldı: hər birində unikal `<title>`, `description`, absolut `canonical`, `og:title/og:description/og:url/og:site_name/og:image`.
    - Xəbər detalı: `og:type=article`, `article:published_time`, `article:author` düzgün; `og:image` public əlavədən gəlir.
    - **Baxış sayğacı testi:** API oxunuşu `+1` artırır; səhifə yükləməsi də yalnız `+1` artırdı → `generateMetadata` ikiqat saymır (`cache()` işləyir).
  - **Qalan:** xəbər OG şəkli backend host-undadır (bax §5.8); statik `opengraph-image` hələ yoxdur (Mərhələ 5).
- [x] Mərhələ 3 — struktur data (**tətbiq olundu**):
  - `app/lib/schema.ts` *(yeni)* — `organizationSchema`, `websiteSchema`, `breadcrumbSchema`, `faqSchema`, `articleSchema`. Bütün URL-lər `absoluteUrl()` ilə absolutlaşır; backend-də doldurulmamış sahələr (`"Əlavə olunacaq"`) struktur data-ya **düşmür**.
  - `app/components/JsonLd.tsx` *(yeni)* — `JSON.stringify` + `<` → `\u003c` qaçışı (məzmunda `</script>` olsa belə teq vaxtından əvvəl bağlanmır).
  - `app/layout.tsx` — hər səhifədə `Organization` (`@id: /#organization`, logo, telefon, ünvan, `contactPoint`) və `WebSite` (`@id: /#website`, `publisher` → organization).
  - `app/components/PageHero.tsx` — `BreadcrumbList` vizual `crumbs` prop-undan **avtomatik** qurulur; sonuncu element `item`-siz (cari səhifə). Ayrıca əl işi yoxdur.
  - `app/faq/page.tsx` — `FAQPage` (`landingContent.faqs`, 7 sual).
  - `app/xeberler/[id]/page.tsx` — `NewsArticle` (`headline`, `datePublished/dateModified`, `author`, `image`, `publisher` → organization `@id`) + `BreadcrumbList` (Ana səhifə → Xəbərlər → başlıq).
  - `app/taqdimat/page.tsx` — mövcud `VideoObject`-də `publisher.name: "MTK"` hardcode əvəzinə `@id` istinadı.
  - **Yoxlama:** `npx tsc --noEmit` → 0; `npx eslint` (dəyişən fayllar) → 0; `npm run build` → `✓ Compiled successfully`. `next start` ilə 8 marşrutun bütün JSON-LD blokları `JSON.parse` edildi — xətasız:
    | Marşrut | Bloklar |
    | --- | --- |
    | `/` | Organization, WebSite |
    | `/sistem`, `/elaqe`, `/xeberler` | + BreadcrumbList |
    | `/faq` | + FAQPage (7 sual) |
    | `/telimat/binalar` | Breadcrumb (3 səviyyə) |
    | `/taqdimat` | + VideoObject |
    | xəbər detalı | + NewsArticle (tarix, müəllif, şəkil) |
  - **Qalan:** `Organization` yalnız backend-də ünvan/telefon dolu olduqda tam olur (hazırda doludur); `SoftwareApplication` (opsional) əlavə edilməyib — Google bunun üçün zəngin nəticə göstərmir.
- [x] Mərhələ 4 — semantik HTML və daxili linklər (**tətbiq olundu**):
  - `app/xeberler/[id]/page.tsx` — iç-içə `<main>` → `<div>` (artıq HTML-də **1** `<main>`); şəkil `alt`-ı `"<başlıq> — şəkil N"`, `decoding="async"`; footer-də hardcoded "MTK" → `getCompanyName()`.
  - `app/components/BBCode.tsx` — `[img=alt mətni]…[/img]` dəstəyi (əvvəl `alt=""` idi); `app/lib/bbcode.ts` sənədləşməsi yeniləndi.
  - `app/content.ts` + `app/components/Modules.tsx` — hər modul kartına `guideSlug`; `/sistem`-də "Bu modulun təlimatı →" linki (**8** daxili link). `app/landing.css`-ə `.c-module-link`.
  - **Yoxlama:** xəbər səhifəsində `<main>` sayı **1**; alt mətnləri düzgün; `/sistem`-də 8 unikal `/telimat/*` linki.
- [x] Mərhələ 5 — performans (**qismən tətbiq olundu**):
  - `app/lib/api/company.ts` — `cache: "no-store"` → `next: { revalidate: 300 }` (şirkət adı/əlaqə 5 dəq keşlənir; hər render-də backend sorğusu getmir).
  - `public/og-image.jpg` — 1200×630 brend OG şəkli (`sharp` ilə render); `app/lib/seo.ts` `DEFAULT_OG_IMAGE` və kök layout ona keçdi. `og:url` ana səhifə üçün də əlavə olundu.
  - **Qəsdən toxunulmayan:** `force-dynamic`-in kökdən götürülməsi (Keycloak konfiqurasiyasının runtime-a köçürülməsini tələb edir — ayrıca tapşırıq, risk yüksəkdir). Xəbər şəkillərinin same-origin proxy-si (`§5.8`) də açıq qalır.
- [x] Mərhələ 6 — monitorinq (**hazırlıq**):
  - `app/layout.tsx` — `verification.google` / `verification.other["msvalidate.01"]` env dəyişənlərindən oxunur (`NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_BING_SITE_VERIFICATION`); dəyər yoxdursa teq çıxmır.
  - `app/not-found.tsx` — `robots: { index: false, follow: false }`.
  - `README.md` — env nümunəsinə istəyə bağlı SEO dəyişənləri və `APP_URL` xəbərdarlığı əlavə olundu.
  - **İstifadəçi tərəfində qalan:** GSC/Bing-də mülkiyyət təsdiqi və `sitemap.xml`-in göndərilməsi (kodla edilə bilməz).

---

### Əlavə A — Yoxlama əmrləri

```powershell
# build və tip yoxlaması
npx tsc --noEmit
npm run build

# robots / sitemap
curl.exe -s https://mtk.vahid.az/robots.txt
curl.exe -s https://mtk.vahid.az/sitemap.xml | Select-String "<loc>"

# panel noindex
curl.exe -sI https://mtk.vahid.az/panel | Select-String "X-Robots-Tag"

# TTFB
curl.exe -o NUL -s -w "TTFB: %{time_starttransfer}s  Total: %{time_total}s" https://mtk.vahid.az/
```

### Əlavə B — Fayl xəritəsi

| Fayl | Mərhələ | Nə üçün |
| --- | --- | --- |
| `app/lib/site.ts` | 1 | `SITE_URL`, `absoluteUrl` |
| `app/robots.ts` | 1 | `robots.txt` |
| `app/sitemap.ts` | 1 | `sitemap.xml` |
| `next.config.ts` | 1 | `X-Robots-Tag` başlıqları |
| `app/layout.tsx` | 1, 3 | `metadataBase`, şablon, `Organization`/`WebSite` |
| `app/lib/seo.ts` | 2 | `pageMetadata()` |
| `app/lib/schema.ts` | 3 | JSON-LD qurucuları (`Organization`, `WebSite`, `BreadcrumbList`, `FAQPage`, `NewsArticle`) |
| `app/*/page.tsx` (11 fayl) | 2 | unikal başlıq/təsvir/canonical/OG |
| `app/xeberler/[id]/page.tsx` | 2, 3, 4 | `generateMetadata`, `NewsArticle`, `<main>` düzəlişi, `alt` |
| `app/lib/api/articles.ts` | 1, 2 | keşlənən sitemap sorğusu, `cache()` sarğısı |
| `app/components/JsonLd.tsx` | 3 | struktur data bloku |
| `app/components/PageHero.tsx` | 3 | `BreadcrumbList` (avtomatik) |
| `app/lib/api/company.ts` | 5 | `revalidate: 300` |
| `public/og-image.jpg` | 5 | brend OG şəkli (1200×630) |
| `app/content.ts`, `app/components/Modules.tsx` | 4 | modul → təlimat daxili linkləri |
| `app/components/BBCode.tsx`, `app/lib/bbcode.ts` | 4 | `[img=alt]` dəstəyi |
| `app/not-found.tsx` | 6 | 404 `noindex` |
