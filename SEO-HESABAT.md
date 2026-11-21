# SEO işləri — yekun hesabat

**Layihə:** MTK idarəetmə sistemi (Next.js 16.3.6, App Router)
**Domen:** `https://mtk.vahid.az`
**Tarix:** 2026-11
**Əhatə:** ictimai sayt (`/`, `/sistem`, `/telimat/**`, `/xeberler/**`, `/haqqimizda`, `/faq`, `/elaqe`, `/mexfilik`, `/taqdimat`)

> Texniki detallar, kod nümunələri və gələcək tövsiyələr: **`SEO.md`**. Bu sənəd icra nəticələrinin hesabatıdır.

---

## 1. İcmal

Audit zamanı saytın 11 ictimai səhifəsindən yalnız **1**-də (`/taqdimat`) tam metadata var idi; `sitemap.xml`, `robots.txt`, canonical, `metadataBase`, brend şablonu və struktur data yox idi. Panelin 60+ səhifəsi crawler üçün açıq idi.

İcra olunan 6 mərhələdən **1–4 tam**, **5 qismən**, **6 hazırlıq səviyyəsində** tamamlandı:

| Nəticə | Əvvəl | Sonra |
| --- | --- | --- |
| Brendli `<title>` | 1/11 | **11/11** |
| Unikal `description` | 1/11 | **11/11** |
| Canonical | 0/11 | **11/11** |
| OG/Twitter (şəkil daxil) | 1/11 | **11/11** |
| `sitemap.xml` | yox | **22 URL** (9 statik + 12 təlimat + xəbərlər) |
| `robots.txt` + panel `noindex` | yox | **var** |
| JSON-LD | 1 səhifə (`VideoObject`) | **5 tip, bütün səhifələrdə** |
| Brend OG şəkli | yox | **`/og-image.jpg` (1200×630)** |
| Daxili linklər (`/sistem` → təlimat) | 0 | **8** |

---

## 2. Görülən işlər

### Mərhələ 1 — Texniki təməl

- `app/lib/site.ts` — `SITE_URL` (`APP_URL`-dən, default `https://mtk.vahid.az`), `absoluteUrl()`, `siteTitle()`.
- `app/robots.ts`, `app/sitemap.ts` — `force-dynamic` (səbəb: `APP_URL` runtime verilir; statik prerender onu build zamanı `localhost` kimi dondurardı).
- `app/layout.tsx` — `metadataBase`, `title.default` + `%s — <şirkət>` şablonu, `openGraph`, `twitter`, `robots`, `themeColor` (işıq/tünd).
- `next.config.ts` — `/panel`, `/panel-preview`, `/auth` üçün `X-Robots-Tag: noindex, nofollow`.
- `app/lib/api/articles.ts` — `getArticlesForSitemap()` (1 saat keş, backend düşsə boş massiv).

### Mərhələ 2 — Səhifə metadata-sı

- `app/lib/seo.ts` — `pageMetadata()`: canonical + tam OG + Twitter bir yerdə.
- 10 səhifə `generateMetadata()`-a keçdi; hər birinə unikal təsvir və canonical verildi.
- `/elaqe` təsviri backend-dən gələn telefon/e-poçt/ünvan ilə dinamikdir.
- `/telimat/[modul]` təsviri `guide.summary`-dən götürülür.
- `/xeberler/[id]` — yeni `generateMetadata`: `og:type=article`, `article:published_time`, `article:author`, şəkil.
- `getPublishedArticle` `cache()` ilə sarındı — baxış sayğacı ikiqat artmır (ölçmə ilə təsdiqləndi).

### Mərhələ 3 — Struktur data

- `app/lib/schema.ts` + `app/components/JsonLd.tsx`.
- `Organization` (ad, logo, telefon, ünvan, `contactPoint`) və `WebSite` — hər səhifədə.
- `BreadcrumbList` — `PageHero`-nun mövcud `crumbs` prop-undan **avtomatik**.
- `FAQPage` — `/faq` (7 sual), `NewsArticle` — xəbər detalı, `VideoObject` — `/taqdimat` (mövcud, `publisher` `@id`-yə keçirildi).

### Mərhələ 4 — Semantik HTML və daxili linklər

- Xəbər səhifəsindəki iç-içə `<main>` aradan qaldırıldı → səhifədə **1** `<main>`.
- Şəkil `alt`-ları mənalı oldu (`"<başlıq> — şəkil N"`), `decoding="async"`.
- BBCode `[img=alt mətni]` dəstəyi əlavə olundu.
- `/sistem`-də hər modul kartı öz təlimatına link verir (8 link) — orphan səhifə riski azalır.
- Xəbər footer-indəki hardcoded "MTK" şirkət adı ilə əvəzləndi.

### Mərhələ 5 — Performans (qismən)

- Şirkət adı/əlaqə məlumatı `no-store` → **5 dəqiqəlik keş** (hər render-də backend sorğusu getmir).
- **Brend OG şəkli** `public/og-image.jpg` (1200×630) hazırlandı və bütün səhifələrə qoşuldu.
- Açıq qaldı: `force-dynamic`-in daraldılması (Keycloak konfiqurasiyasının runtime-a köçürülməsi tələb olunur) və xəbər şəkillərinin same-origin proxy-si.

### Mərhələ 6 — Monitorinq hazırlığı

- `verification` metadata-sı env ilə: `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_BING_SITE_VERIFICATION`.
- 404 səhifəsi `noindex`; README-də env nümunəsi və `APP_URL` xəbərdarlığı.
- **İstifadəçi tərəfində qalan:** Search Console/Bing-də təsdiq və sitemap göndərişi.

---

## 3. Texniki təsdiq

| Yoxlama | Nəticə |
| --- | --- |
| `npx tsc --noEmit` | **0 xəta** |
| `npx eslint app` | 5 problem — **hamısı əvvəldən mövcud** (yeni fayllarda 0) |
| `npm run build` | `✓ Compiled successfully` |
| `/robots.txt` | 4 `Disallow` + `Host` + `Sitemap` |
| `/sitemap.xml` | 22 `<loc>`, hamısı `https://mtk.vahid.az/...` |
| `HEAD /panel` | `X-Robots-Tag: noindex, nofollow` |
| 10 səhifənin `<head>`-i | unikal `title`, `description`, absolut `canonical`, tam OG |
| JSON-LD (8 marşrut) | bütün bloklar `JSON.parse` — xətasız |
| Xəbər `<main>` sayı | 1 |
| Xəbər baxış sayğacı | səhifə yükləməsi **+1** (əvvəl ikiqat olardı) |
| `/og-image.jpg` | `200 image/jpeg`, 1200×630, 69 KB |

Köhnə eslint problemləri: `components/SiteVideoPlayer.tsx:321`, `panel/SignedDocuments.tsx:218`, `panel/binalar/menzil/[id]/ApartmentDetailView.tsx:322`, `panel/hr/CreateDocumentModals.tsx:156`, `panel/shared/finance/hooks.ts:93`.

---

## 4. Ən mühüm tapıntılar

1. **Sitemap/robots runtime env asılılığı.** `APP_URL` build zamanı deyil, konteynerdə verilir. Standart `revalidate` ilə statik sitemap `localhost` URL-ləri ilə "donurdu" — buna görə hər ikisi `force-dynamic` edildi, xəbər siyahısı isə fetch səviyyəsində keşlənir.
2. **Xəbər baxış sayğacı tələsi.** `getPublishedArticle()` hər GET-də backend sayğacını artırır. `generateMetadata` əlavə etsək hər baxış ikiqat sayılacaqdı — `cache()` sarğısı ilə qarşısı alındı və ölçüldü.
3. **Metadata shallow merge.** Next-də səhifə `openGraph` verdikdə kök layout-un OG obyekti tamamilə əvəz olunur; `title` ilə `og:title` ayrı sahələrdir. Ona görə `pageMetadata()` hər dəfə tam obyekt qaytarır.
4. **Client layout məhdudiyyəti.** `app/panel/layout.tsx` `"use client"` olduğu üçün `<meta name="robots">` verə bilmir — `noindex` yalnız HTTP başlığı ilə mümkündür.
5. **Audit düzəlişi.** İlkin auditdə "JSON-LD yoxdur" deyilmişdi; əslində `/taqdimat`-da `VideoObject` var idi. Sənəd düzəldildi.

---

## 5. Açıq məsələlər

| # | Məsələ | Təsir | Tövsiyə |
| --- | --- | --- | --- |
| 1 | `force-dynamic` bütün saytı əhatə edir | TTFB, LCP, server yükü | Keycloak konfiqurasiyasını runtime-a köçürüb statik/ISR-ə keçmək (ayrıca tapşırıq, auth testi tələb edir) |
| 2 | Xəbər OG şəkli API host-undadır | Paylaşım önizləməsi API public deyilsə işləməz | `NEXT_PUBLIC_API_URL`-in public olmasını təmin etmək və ya `/api/article-image/[id]` proxy-si |
| 3 | GSC/Bing təsdiqi | İndeks monitorinqi yoxdur | Env dəyişənlərini doldurub Search Console-da sitemap göndərmək |
| 4 | OG şəklində "MTK" yazılıb, şirkət adı "Səfəroğlu" | Brend uyğunsuzluğu | Şəkli şirkət adı ilə yenidən render etmək (bir komanda) |
| 5 | Backend-də "bütün xəbərlər" səhifələməsi yoxdur | Sitemap son 200 xəbərlə məhduddur | `GET /articles/published?page=` əlavə etmək |
| 6 | Bütün dəyişikliklər commit olunmayıb | Risklərin idarəsi | `git add` + review + commit |

---

## 6. İstehsal üçün yoxlama siyahısı

```powershell
# 1) Domen düzgündürmü?
docker exec <container> printenv APP_URL      # https://mtk.vahid.az/ olmalıdır

# 2) Deploy sonrası
curl.exe -s https://mtk.vahid.az/robots.txt
curl.exe -s https://mtk.vahid.az/sitemap.xml | Select-String "<loc>"
curl.exe -sI https://mtk.vahid.az/panel | Select-String "X-Robots-Tag"
curl.exe -sI https://mtk.vahid.az/og-image.jpg
```

- [ ] `APP_URL=https://mtk.vahid.az/` (sonunda slash, `https`)
- [ ] `NEXT_PUBLIC_API_URL` public domenə baxır
- [ ] GSC/Bing təsdiq env-ləri (istəyə bağlı)
- [ ] Search Console-da `sitemap.xml` göndərilib
- [ ] LinkedIn Post Inspector / Facebook Debugger ilə OG önizləməsi yenilənib

---

## 7. Gözlənilən effekt

- **Qısa müddət (1–4 həftə):** bütün ictimai səhifələr sitemap vasitəsilə indeksə düşür; panel səhifələri indeksdən çıxır; paylaşımlarda başlıq + şəkil görünür.
- **Orta müddət (1–3 ay):** brendli başlıqlar və unikal təsvirlər CTR-i artırır; breadcrumb/`Organization` siqnalları brend axtarışlarında görünürlüyü yaxşılaşdırır; `/sistem` → təlimat linkləri crawl dərinliyini artırır.
- **Uzun müddət:** real artım məzmundan asılıdır — xəbərlərin müntəzəm yayımlanması və təlimat səhifələrinin mətninin genişləndirilməsi əsas rıçaqdır. Texniki SEO bunun üçün şərait yaradır, təkbaşına trafik gətirmir.

> **Ölçmə xatırlatması:** bu hesabatda real Lighthouse/CrUX ölçməsi yoxdur (Mərhələ 0 açıqdır). Deploy-dan sonra PageSpeed Insights ilə mobil LCP/TTFB ölçülməlidir.
