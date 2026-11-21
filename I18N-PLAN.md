# Çoxdillilik planı — Azərbaycan / Rus

> **Əhatə: YALNIZ `MTK-UI`.** Bu mərhələdə `MTK` API layihəsinə heç bir dəyişiklik edilmir — nə kod, nə resurs faylı, nə də verilənlər bazası sxemi. Backend-in lokallaşdırılması üçün hazırlanmış iş siyahısı §Əlavə A-da saxlanılır və ayrıca mərhələ kimi sonra icra olunur.

Məqsəd: `MTK-UI` interfeysini **AZ (default)** və **RU** dillərində tam işlək etmək — bütün səhifələr, panel, menyu, formalar, cədvəllər, xəta mesajları, SEO.

---

## 1. Qərarlar (kilidlənib)

| Mövzu | Qərar |
|---|---|
| Əhatə | Yalnız `MTK-UI`. Backend API-yə dəyişiklik **yoxdur**. |
| Dillər | `az` (default) + `ru`. Struktur `en` üçün açıq qalır. |
| URL sxemi | Tam prefiks + **ingilis yol seqmentləri** (hər iki dildə eyni): `/az/guides`, `/ru/guides`. `/` → `/az`. |
| Panel | Prefiks altında: `/az/panel`, `/ru/panel`. |
| Mənbə dil | `az` — bütün açarlar əvvəl AZ yazılır, RU tərcümə olunur. |
| Backend mətnləri | Olduğu kimi (AZ) qalır; frontend göründüyü yerlərdə öz mətninə keçir (bax: §2). |

**Nəticə:** `/` → `/az` yönləndirməsi mövcud linkləri dəyişir. Əgər mövcud AZ URL-lərini qorumaq istəsəniz, `localePrefix: "always"` → `"as-needed"` etmək kifayətdir — AZ prefikssiz qalır, RU `/ru` alır.

### 1.1 URL xəritəsi (ictimai sayt)

Yol seqmentləri **ingilis dilindədir və hər iki dildə eynidir** — yalnız prefiks dəyişir. Bu, transliterasiya problemi, kiril linklərinin kodlanması və ayrıca `pathnames` xəritəsi ehtiyacını aradan qaldırır.

| Daxili səhifə | AZ URL | RU URL |
|---|---|---|
| Ana səhifə | `/az` | `/ru` |
| Sistem | `/az/system` | `/ru/system` |
| Təlimat | `/az/guides` | `/ru/guides` |
| Təlimat (modul) | `/az/guides/buildings` | `/ru/guides/buildings` |
| Xəbərlər | `/az/news` | `/ru/news` |
| Xəbər (detal) | `/az/news/<id>` | `/ru/news/<id>` |
| Haqqımızda | `/az/about` | `/ru/about` |
| FAQ | `/az/faq` | `/ru/faq` |
| Əlaqə | `/az/contact` | `/ru/contact` |
| Video təqdimat | `/az/presentation` | `/ru/presentation` |
| Məxfilik | `/az/privacy` | `/ru/privacy` |
| Panel | `/az/panel/...` | `/ru/panel/...` (ingilis seqmentlər, hər iki dildə eyni) |

**Təlimat slug-ları:** `buildings`, `inventory`, `contracts`, `debts`, `finance`, `transactions`, `reports`, `appeals`, `hr`, `users`, `administration`, `profile`.

### 1.2 Panel URL xəritəsi

Panel seqmentləri də ingiliscədir (bax: `next.config.ts` → `LEGACY_PANEL_REDIRECTS`);
köhnə AZ ünvanları 308 ilə yeniyə yönləndirilir.

| Modul | URL |
|---|---|
| Ümumi baxış | `/panel` |
| Binalar | `/panel/buildings/list`, `/panel/buildings/building/[id]` |
| Mənzillər | `/panel/buildings`, `/panel/buildings/apartment/[id]` |
| Qarajlar | `/panel/buildings/garages`, `/panel/buildings/garage/[id]` |
| Sahiblər | `/panel/buildings/owners`, `/panel/buildings/owners/[id]` |
| İnventar | `/panel/inventory/warehouse`, `materials`, `receipts`, `issues` |
| Maliyyə | `/panel/finance`, `payments`, `charges`, `expenses`, `payroll`, `extra-income`, `tariffs`, `vacation-pays` |
| Borclar | `/panel/debts`, `/panel/debts/vendors` |
| Müqavilələr | `/panel/contracts`, `/panel/contracts/[id]` |
| Tədarükçülər / Müştərilər | `/panel/vendors`, `/panel/customers` |
| Tranzaksiyalar | `/panel/transactions` |
| Hesabatlar | `/panel/reports`, `/panel/reports/overview` |
| Müraciətlər | `/panel/appeals`, `/panel/appeals/[id]` |
| HR | `/panel/hr/employees`, `requests`, `orders`, `timesheet`, `calendar`, `dictionaries` |
| İdentifikasiya | `/panel/users`, `/panel/roles`, `/panel/groups` |
| Xəbərlər / Profil | `/panel/news`, `/panel/profile` |
| İdarəetmə | `/panel/administration`, `/panel/audit` |

**Köhnə URL-lər:** `next.config.ts` → `LEGACY_REDIRECTS` — bütün əvvəlki AZ seqmentləri (`/telimat`, `/xeberler`, `/sistem`, ... və təlimat slug-ları) **308** ilə yeniyə yönləndirilir. Prefikssiz ünvan (`/telimat`) əvvəlcə middleware ilə dilə yönləndirilir, sonra 308 alır (iki addım).

---

## 2. Backend toxunulmadıqda nə olur — və frontend nə edir

Bu, planın ən vacib hissəsidir: hansı mətnin haradan gəldiyini bilmək lazımdır.

| Element | Mənbə | İndiki | Frontend kompensasiyası | Qalıq |
|---|---|---|---|---|
| Bütün UI mətnləri | Frontend | AZ | Tam tərcümə | ✅ Həll olunur |
| Tarix / rəqəm / valyuta formatı | Frontend (`Intl`) | `az-AZ` | `Intl` + `lang` | ✅ Həll olunur |
| Rol adları | Frontend (`roleConstants.ts`) | AZ | `messages`-ə köçür | ✅ |
| Status/enum etiketləri | Frontend xəritələri | AZ | `messages`-ə köçür | ✅ |
| 401/403/404/qoşulma xətaları | Frontend (`errors.ts`) | AZ | `messages`-ə köçür | ✅ |
| Domain xətaları (`{ error, code }`) | **Backend** | AZ mətn + `code` | `code` varsa `errors.<code>` açarından göstər, yoxsa backend mətninə fallback | ⚠️ Yalnız frontend-də xəritələnmiş kodlar tərcümə olunur |
| FluentValidation mesajları (~300) | **Backend** | AZ | Frontend-də əvvəlcədən validasiya (required, min/max, format) → əksər səhv backendə çatmır | ⚠️ Qismən |
| Uğur mesajları (`"Uğurla icra edildi"`) | **Backend** | AZ | Cavabdakı `message` əvəzinə frontend öz mətnini göstərir | ✅ |
| PDF / Word / Excel sənədləri | **Backend** | AZ | Yalnız düymə və ətraf mətn tərcümə olunur | ❌ Sənədin özü AZ |
| E-poçtlar | **Backend** | AZ | — | ❌ AZ |
| Xəbər məzmunu | **Backend DB** | Tək dildə | RU səhifədə məzmun AZ göstərilir + qeyd: «Материал только на азербайджанском языке» | ⚠️ Qismən |
| Assistant cavabları | **Backend** (system prompt) | AZ | Widget interfeysi tərcümə olunur | ❌ Cavablar AZ |
| Keycloak login/hesab səhifələri | **Backend repo** (`themes/`) | AZ | — | ❌ AZ |
| Şirkət adı / ünvan / telefon | Backend `CompanyProfile` | AZ | Tərcümə olunmur (brend/məlumat) | ➖ Qəbul edilir |

**Nəticə:** istifadəçi `/ru`-da tam rus dilində interfeys görəcək. Backend-dən gələn sənəd, e-poçt və validasiya mətnləri AZ qalacaq — bu, texniki məhdudiyyət deyil, **qəbul edilmiş müvəqqəti vəziyyətdir** və §Əlavə A bitəndə aradan qalxır.

---

## 3. Arxitektura (frontend)

### 3.1 Kitabxana

**`next-intl` 4.15+** — Next 16 və React 19 ilə uyğundur (peer dependency yoxlanılıb).

Niyə hazır kitabxana:
- `[lang]` seqmenti, `generateStaticParams`, `setRequestLocale` hazır
- `Link` / `useRouter` / `usePathname` prefiksi avtomatik idarə edir → **197 panel faylında `href` dəyişmir**
- ICU mesaj formatı (parametr, cəm, tarix/ədəd)
- Tip təhlükəsizliyi

### 3.2 Fayl strukturu

```
MTK-UI/
  proxy.ts                     # CSP + locale yönləndirməsi + x-nonce / x-pathname
  next.config.ts               # next-intl plugin + experimental.globalNotFound
  lib/
    site.ts                    # SITE_URL (app/[lang] və app/sitemap üçün ortaq)
    apkRelease.ts              # APK məlumatı (API route + komponentlər üçün ortaq)
  i18n/
    routing.ts                 # defineRouting({ locales: ["az","ru"], defaultLocale: "az" })
    request.ts                 # getRequestConfig — messages yükləmə
    navigation.ts              # createNavigation → Link, useRouter, usePathname, redirect
    messages.ts                # `az` mənbə, `ru` tip yoxlaması
  messages/
    az.json                    # mənbə (bütün açarlar)
    ru.json                    # tərcümə (eyni struktur)
  app/
    [lang]/
      layout.tsx               # kök layout (html lang, provider, metadata)
      page.tsx
      sistem/ telimat/ xeberler/ haqqimizda/ faq/ elaqe/ taqdimat/ mexfilik/
      auth/callback/page.tsx
      panel/...                # mövcut struktur saxlanılır
      components/  lib/  globals.css  landing.css  panel-*.css  content.ts  guides.ts
      not-found.tsx  error.tsx
    api/...                    # prefikssiz qalır (APK, CSP report)
    global-not-found.tsx       # uyğun gəlməyən URL üçün tam HTML sənədi
    global-error.tsx           # kökdə qalır (öz <html>-ni render edir)
    robots.ts  sitemap.ts  icon.png  apple-icon.png
```

**Nə üçün `lib/site.ts` və `lib/apkRelease.ts` kökdə:** hər ikisi həm `app/[lang]` içindən, həm də prefikssiz kök fayllardan (`app/api/apk/*`, `app/sitemap.ts`, `app/robots.ts`) istifadə olunur — `[lang]` seqmenti daxilində saxlamaq API route-larına `../../[lang]/lib/...` kimi qəribə import yazdırardı.

### 3.3 Mesaj faylları

> **Panel qeydi:** panel mətnləri bir nəhəng JSON-da deyil, `messages/<dil>/` altındaki
> fraqmentlərdə saxlanılır (`base.json`, `panel-common.json`, `panel-<modul>.json`).
> `messages/<dil>.json` **generated**-dir: `npm run i18n:build` onları birləşdirir və
> `predev`/`prebuild` avtomatik işlədir. Yeni açar əlavə etmə qaydası: `PANEL-I18N.md`.

Açarlar namespace üzrə bölünür:

```jsonc
// messages/az.json
{
  "common": { "save": "Yadda saxla", "cancel": "Ləğv et", "loading": "Yüklənir…", "rows": "{n} sətir" },
  "nav":    { "overview": "Ümumi baxış", "buildings": "Binalar", "inventory": "İnventar" },
  "auth":   { "login": "Daxil ol", "logout": "Çıxış", "callbackError": "Giriş kodu tapılmadı." },
  "site":   { "hero": { "title": "…" }, "faq": { "…": "…" } },
  "panel":  { "buildings": { "…": "…" }, "finance": { "…": "…" } },
  "errors": { "forbidden": "Bu əməliyyat üçün icazəniz yoxdur.", "connection": "Backend-ə qoşulmaq mümkün olmadı." },
  "backendMessages": { "ArticleNotFound": "…", "Charge.AlreadyExists": "…" }
}
```

Qaydalar:
- Açar **mənanı** bildirir (`panel.buildings.createTitle`), mətnin özünü yox.
- Dinamik mətn yalnız ICU parametri ilə: `"greeting": "Salam, {name}"`.
- RU cəm formaları: `"{count, plural, one {# строка} few {# строки} other {# строк}"}`.
- `messages/ru.json` üçün `satisfies typeof azMessages` → çatışmayan/artıq açar **build-də sınır**.

`800` açardan sonra namespace-lər ayrı fayllara çıxarılır (`messages/az/panel-binalar.json` və s.) və `request.ts`-də birləşdirilir.

### 3.4 Locale-in ötürülməsi

- **Server:** `app/[lang]/layout.tsx` → `setRequestLocale(lang)` + `<html lang={lang}>`.
- **Client:** `<NextIntlClientProvider>`; `useTranslations("panel.buildings")`.
- **Server komponenti:** `await getTranslations("site")`.
- **Dərin server utilitləri:** `import { lang } from "next/root-params"`.
- **CSP:** locale URL-dən oxunur, JS/cookie lazım deyil → yanıb-sönmə (FOUC) yoxdur.

### 3.5 `Link` və naviqasiya

45 fayl `next/link`, 16 fayl `next/navigation` import edir. Hər faylda **yalnız import sətri** dəyişir:

```ts
import { Link } from "@/i18n/navigation";           // next/link əvəzinə
import { useRouter, usePathname } from "@/i18n/navigation"; // next/navigation əvəzinə
```

`Link` prefiksi özü əlavə edir: `href="/panel/binalar"` → `/az/panel/binalar`. Dinamik `href`-lər (`/panel/binalar/menzil/${id}`) olduğu kimi işləyir.

Əl ilə düzəliş tələb edən yerlər:
- `router.replace("/")`, `redirect("/panel/muracietler")` — 6 yer
- `proxy.ts` yönləndirməsi (§4.1)
- `robots.ts`: `disallow: ["/*/panel", "/*/panel-preview", "/*/auth", "/api"]`
- `app/api/**` — prefikssiz qalmalıdır

### 3.6 Formatlaşdırma

`app/lib/format.ts` və 12 `localeCompare`, 15 `toLocale*`, 6 `Intl.*` çağırışı locale-aware olur:

```ts
const nf = new Map<string, Intl.NumberFormat>();
export function formatMoney(value: number, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "AZN", maximumFractionDigits: 2 }).format(value);
}
export function dateOnly(iso: string | null | undefined, locale = "az") { /* Intl.DateTimeFormat(locale, …) */ }
export function compareText(a: string, b: string, locale = "az") { return a.localeCompare(b, locale); }
```

- AZ və RU hər ikisi vergüllü onluq, boşluqlu minlik istifadə edir → görünüş demək olar eyni qalır.
- `₼` hər iki dildə saxlanılır (qərar §9).
- `Intl` obyektləri modul səviyyəsində keşlənir.

### 3.7 SEO

- `generateMetadata` `lang`-dan asılı: `title`, `description`, `openGraph.locale` (`az_AZ` / `ru_RU`), `alternates.canonical` + `alternates.languages` (`az`, `ru`, `x-default`).
- `sitemap.ts`: hər səhifə iki URL kimi, `alternates.languages` ilə.
- `robots.ts` yenilənir.
- JSON-LD (`schema.ts`) `inLanguage` sahəsi.
- `lang` atributu `<html>`-də (`ru` → `lang="ru"`).

### 3.8 API ilə əlaqə (backend dəyişmədən)

1. **`Accept-Language` header-i indidən əlavə olunur** (`apiFetch`, `apiFetchFile`, `apiUploadFile`) — backend üçün heç nə dəyişmir, lakin §Əlavə A bitəndə heç bir frontend işi qalmayacaq.
2. **Xəta mesajları:** `apiFetch` cavab gövdəsini `{ error, code }` kimi parse edir (`BaseController.BadRequest` artıq `code` qaytarır). `errors.ts`:
   ```ts
   const { error, code } = JSON.parse(body);
   if (code && hasKey(`backendMessages.${code}`)) return t(`backendMessages.${code}`);
   return error; // backend AZ mətni — fallback
   ```
   Yalnız istifadəçinin tez-tez gördüyü ~20 kod xəritələnir (məs. `Charge.AlreadyExists`, `*NotFound`, `*Forbidden`). Qalanı AZ fallback ilə qalır.
3. **Uğur mesajları:** `AssistantChat` və digər yerlərdə backend `message`-i əvəzinə frontend mətni göstərilir (`"Əməliyyat yerinə yetirildi."` → `t("common.done")`).
4. **Frontend validasiyası gücləndirilir** — `required`, `min`, `max`, tarix/format yoxlamaları formada aparılır ki, istifadəçi AZ backend mesajı əvəzinə RU səhvi görsün. Bu, hər formada olmasa da, ən çox işlənən 15–20 formada edilir.

### 3.9 Xəbər məzmunu

Backend tək dildə saxlayır. Frontend:
- `/ru/xeberler` — başlıq/xülasə varsa göstərilir, məzmun AZ olduğu üçün səhifənin yuxarısında qeyd: «Материал доступен только на азербайджанском языке».
- `ArticleFormModal` (admin) — yalnız AZ sahələr; RU-da «Редактирование доступно на азербайджанском» qeydi.
- Alternativ (frontend-only): məqalə məzmununu göstərməmək — **tövsiyə edilmir**, məlumat itkisi olar.

### 3.10 Assistant widget

- Widget interfeysi (başlıq, placeholder, düymələr, xəta mətnləri, təsdiq pəncərəsi) tərcümə olunur.
- Cavablar backend prompt-una görə AZ qalır. RU interfeysdə kiçik qeyd: «Ответы помощника доступны на азербайджанском языке» və ya heç bir qeyd (qərar §9).
- `useSpeechRecognition.ts` dil parametri (`az-AZ` → `ru-RU`) — bu, frontend dəyişikliyidir və səsli girişi RU-da işlədir.

---

## 4. Miqrasiya xəritəsi (yalnız frontend)

| Kateqoriya | Say | Necə |
|---|---|---|
| `next/link` importu | 45 | Bir sətirlik import əvəzi (§3.5) |
| `next/navigation` importu | 16 | `useRouter` / `usePathname` / `redirect` əvəzi |
| `href="/..."` literalı | 35 | Əksəriyyəti `Link` vasitəsilə — avtomatik |
| Panel səhifə/komponenti | 197 | Faza 3-də modul-modul mətn çıxarışı |
| `"use client"` faylı | 134 | `useTranslations` əlavə olunur |
| `api/apk`, `api/csp-report` | 2 | Prefikssiz qalır — toxunulmur |

**Təmizlik (işə başlamazdan əvvəl):** `app/panel/muraciyetler.backup/` (6 fayl) silinir — istifadə olunmur.

---

## 5. Fazalar

### Faza 0 — Skelet və routing ✅ TAMAMLANDI

- [x] `next-intl` quraşdırma: `i18n/routing.ts`, `i18n/request.ts`, `i18n/navigation.ts`, `i18n/messages.ts`
- [x] `app/*` → `app/[lang]/*` (`git mv` əvəzinə `Move-Item`; git rename-ləri özü tapır)
- [x] `proxy.ts`: CSP + `createIntlMiddleware` birləşdirildi; `x-nonce` və `x-pathname` başlıqları
- [x] `/` → `/az` (307), `generateStaticParams` (`az`, `ru`)
- [x] `LangSwitcher` (Header + panel topbar) — cari yolu/sorğunu saxlayır
- [x] `messages/az.json` + `messages/ru.json` + `i18n:check` skripti
- [x] Auth: `callbackUrl(config, locale)`, `localeHomeUrl`, login/logout dilə görə
- [x] `app/global-not-found.tsx` — uyğun gəlməyən URL üçün tam sənəd (dil + CSS + mövzu)
- [x] Tema serverdən render olunur: `cookies().get("theme")` → `<html data-theme>` (dil keçidində tema itmir)
- [x] `StatusPage` stilləri inline (`statusPageStyles.ts`) — 404/500 həmişə dizaynlı
- [x] `format.ts` locale-aware (`formatMoney`, `formatNumber`, `dateOnly`, `compareText`)
- [x] API client: `Accept-Language` + `{ error, code }` parse (`ApiError.code`)
- [x] 45 faylda `next/link` və 13 faylda `next/navigation` → `@/i18n/navigation`
- [x] SEO: `pageMetadata` locale-aware canonical + `hreflang`; sitemap hər dil üçün ayrı URL
- [x] `robots.txt` dil prefiksinə uyğunlaşdırıldı
- [x] `muraciyetler.backup` silindi

**Yoxlanıldı (production build üzərində):** `/` → 307 `/az`; `/az`, `/ru` 200 və `lang` düzgün; `/ru/telimat/binalar` 200; `/az|/ru` canonical + `hreflang`; `/sitemap.xml` iki dillə; `/api/apk/latest` prefikssiz; 404 hər iki dildə və dizaynlı; `npm run build` və `npm run lint` təmiz (yalnız `video/` layihəsinin köhnə xəbərdarlıqları qalır).

**Məlum məhdudiyyət:** səhifə daxilində `notFound()` (məs. mövcud olmayan xəbər ID-si) Next tərəfindən `__next_error__` qabığında render olunur — mətn və inline CSS düzgündür, lakin `<html lang>` atributu yoxdur. Brauzerdə istifadəçi üçün görünən fərq yoxdur; Faza 4-də yoxlanılır.

**Deploy tələbi (kod deyil, Keycloak admin):** `mtk-web` client-ə `https://<domen>/az/auth/callback` və `https://<domen>/ru/auth/callback` valid redirect URI-ləri, `Post Logout Redirect URIs`-ə isə `/az` və `/ru` əlavə olunmalıdır. Əks halda login `Invalid parameter: redirect_uri` verir.

### Faza 1 — İctimai sayt ✅ TAMAMLANDI

- [x] `content.ts` — iki dilli struktur data (hero, modullar, axın, rollar, statistika, müqayisə, sakinlər, təhlükəsizlik, haqqımızda, xəbərlər, FAQ, əlaqə, bağlanış, Android, footer, video kartları, səhifə mətnləri)
- [x] `guides.ts` — 12 təlimat iki dildə (`getGuides(locale)`, `getGuide(slug, locale)`, `guideSlugs` sitemap üçün)
- [x] `video.ts` — video başlıqları/təsvirləri dilə görə (`getVideoMeta`, `getGuideVideo(slug, locale)`); ID/poster/müddət dildən asılı deyil
- [x] `roleLabel(role, locale)` — rol adları RU (`roleConstants.ts`)
- [x] Bütün ictimai komponentlər: Hero, Modules, Flow, Roles, Stats, Compare, Residents, Security, About, LatestNews, Faq, Contact, Closing, Footer, AndroidApp, VideoFeature, PromoVideo, VideoExperience, PageHero, BackToTop
- [x] `SiteVideoPlayer` — pleyer `aria-label`/`title` mətnləri (`video.*` namespace)
- [x] Səhifələr: `/`, `/sistem`, `/telimat`, `/telimat/[modul]`, `/xeberler`, `/xeberler/[id]`, `/haqqimizda`, `/faq`, `/elaqe`, `/taqdimat`, `/mexfilik`
- [x] Xəbər məzmunu üçün RU qeydi («Содержание новостей пока доступно только на азербайджанском языке»)
- [x] `formatArticleDate(iso, locale)` — ay adları dilə görə
- [x] JSON-LD `inLanguage`, breadcrumb URL-ləri dil prefiksi ilə

**Yoxlanıldı (runtime, hər iki dil):** `/ru`, `/ru/sistem`, `/ru/telimat`, `/ru/telimat/binalar`, `/ru/faq`, `/ru/haqqimizda`, `/ru/elaqe`, `/ru/mexfilik`, `/ru/taqdimat`, `/ru/xeberler`, `/ru/xeberler/[id]` — hamısı `200`, `lang="ru"`, AZ interfeys mətni qalmayıb. Xəbər başlıqları/məzmunu DB-dən AZ gəlir (gözlənilən, `Əlavə A`).

**Qeyd:** `mexfilik` mətninin RU versiyası da tərcümə olunub, lakin hüquqi yoxlama tələb edir (plan §9, sual 3).

### Faza 2 — Panel karkası və ortaq UI ✅ TAMAMLANDI

`nav.ts` (12 modul + 25 tab), `PanelShell`, `UserMenu`, `errors.ts`, `roleConstants.ts`, `ConfirmDialog`, `DateInput`, `Modal`, `ColumnFilter`, `SearchableSelect`, `Pagination`, `StatusBadge`, `Segments`, `PageHeader`, `TableActions`, `BackButton`, `EntityLinks`, `SignedDocuments`, `BulkNomenclaturePicker`, panel `error.tsx` / loading.

**Qəbul meyarı:** `/az/panel` və `/ru/panel` tam işlək, menyu/tab adları tərcümə olunub.

### Faza 3 — Modullar ✅ TAMAMLANDI (12–18 gün → faktiki: bütün modullar)

| Alt-faza | Əhatə | Fayl | Təxmini |
|---|---|---|---|
| 3.1 | Binalar: siyahı, bina detalı, sxem, mənzil, qaraj, sahiblər | ~28 | 3–4 gün |
| 3.2 | Maliyyə: əməliyyatlar, borclar, müqavilələr, tədarükçülər, müştərilər, tariflar, tranzaksiyalar | ~40 | 4–5 gün |
| 3.3 | HR: işçilər, ərizələr, əmrlər, tabel, təqvim, lüğətlər, sənəd modalları | ~40 | 4–5 gün |
| 3.4 | İnventar: anbar, materiallar, daxilolmalar, çıxarışlar | ~15 | 1–2 gün |
| 3.5 | Hesabatlar: ödəniş qrafiki, ümumi hesabat | ~10 | 1–2 gün |
| 3.6 | Müraciətlər, identifikasiya, rollar, qruplar, xəbərlər, profil, idarəetmə, audit | ~25 | 2–3 gün |

Hər alt-faza ayrıca buraxıla bilər — qalan modullar AZ-da qalır, heç nə sınmır.

**Qəbul meyarı (hər alt-faza):** ekranın bütün mətnləri iki dildə; cədvəl başlıqları, düymələr, modal, boş vəziyyət; formul validasiyası frontend-də; RU-da 320px mobil yoxlanılıb.

### Faza 4 — QA və yekunlaşdırma (2–3 gün)

- [ ] Tam QA matrisi (§6)
- [ ] Termin yoxlaması (§8)
- [ ] `I18N-PLAN.md` → `I18N.md`: yeni mətn əlavə etmə qaydası
- [ ] `i18n:check`-in CI-yə qoşulması
- [ ] Backend mətnlərinin siyahısı (§2) sənədləşdirilir — növbəti mərhələ üçün giriş nöqtəsi

**Ümumi: ~23–33 iş günü** (tərcümə daxil, 1 developer). **Faza 0 və Faza 1 bitib** — qalan həcm ~16–24 gün (panel karkası + modullar + QA).

---

## 6. Test strategiyası

| Səviyyə | Yoxlama |
|---|---|
| Statik | `tsc --noEmit` (RU faylında çatışmayan açar → xəta), `npm run build` |
| Lüğət parity | `i18n:check` — `az`/`ru` açarları eyni dəstdir, boş mətn yoxdur, `{param}` uyğundur |
| Sızma yoxlaması | `messages/` xaricində AZ hərfli literal varsa xəbərdarlıq (allowlist: şərh, test) |
| Smoketest (Playwright) | `/` → `/az`; dil dəyişmə; `/ru/panel` login; 3 form göndərmə; PDF yükləmə düyməsi |
| Vizual | RU-da 1440 / 768 / 320px ekran görüntüləri — düymə/tab/cədvəl daşması |
| Manual | Login/logout iki dildə; xəta mesajları (401, 404, backend xətası); xəbər səhifəsi |

---

## 7. Risklər və azaltma

| Risk | Təsir | Azaltma |
|---|---|---|
| 22k sətir mətn — iş həcmi | Böyük | Faza-faza; hər modul ayrıca buraxılır; mexaniki çıxarış skripti |
| Tərcümə keyfiyyəti (maliyyə/HR terminləri) | Yüksək | §8 lüğəti kilidlənir; AI tərcümə + sizin təsdiqiniz |
| RU mətni uzundur → layout sınır | Orta | `white-space`, `flex-wrap`, `min-width` auditi; vizual test |
| Backend xətaları RU-da AZ görünür | Orta | Ən çox rast gəlinən kodlar xəritələnir + frontend validasiyası |
| Xəbər/assistant/sənəd AZ qalır | Orta | İstifadəçiyə qeyd göstərilir; §Əlavə A ilə bağlanır |
| `global-error` / `not-found` prefikssiz qalır | Aşağı | Faza 0-da əl ilə yoxlanılır |
| Köhnə linklər (`/panel/...`) sınır | Orta | `proxy.ts`-də 308: prefikssiz məlum yol → `/az/...` |
| Tərcümə olunmamış yeni kod | Uzunmüddətli | `i18n:check` CI-də bloklayıcı |

---

## 8. Termin lüğəti (RU) — kilidlənməlidir

| AZ | RU | | AZ | RU |
|---|---|---|---|---|
| Bina | Здание | | Əmək haqqı | Заработная плата |
| Mənzil | Квартира | | Məzuniyyət | Отпуск |
| Qaraj | Гараж | | Ərizə | Заявление |
| Sahib | Владелец | | Əmr | Приказ |
| Sakin | Житель | | Tabel | Табель |
| Borc | Задолженность | | Təqvim | Календарь |
| Ödəniş | Оплата | | Müraciət | Обращение |
| Qəbz | Квитанция | | İstifadəçi | Пользователь |
| Müqavilə | Договор | | Rol | Роль |
| Tarif | Тариф | | Qrup | Группа |
| Müştəri | Клиент | | İcazə | Разрешение |
| Tədarükçü | Поставщик | | Audit | Аудит |
| Balans / qalıq | Баланс / остаток | | Xəbər | Новость |
| Avans | Аванс | | Təlimat | Инструкция |
| Hesabat | Отчёт | | Profil | Профиль |
| Anbar | Склад | | Yadda saxla | Сохранить |
| Material | Материал | | Ləğv et | Отменить |
| Nomenklatura | Номенклатура | | Sil | Удалить |
| Daxilolma | Поступление | | Axtar | Поиск |
| Çıxarış | Выдача / списание | | Əlavə et | Добавить |
| İşçi | Сотрудник | | Məlumat tapılmadı | Данные не найдены |

---

## 9. Açıq qərarlar

1. **`/` davranışı** — həmişə `/az`-a yönləndirmə, yoxsa brauzer dilinə görə (`Accept-Language: ru` → `/ru`)? Tövsiyə: yönləndirmə + son seçim cookie-də.
2. **Valyuta** — RU-da `₼` yoxsa `AZN`?
3. **Assistant** — RU interfeysdə «ответы на азербайджанском» qeydi göstərilsin, yoxsa heç nə?
4. **Android tətbiqi (`MTK-MOBILE`)** — bu mərhələyə daxildir, yoxsa ayrı layihə?
5. **Backend mərhələsi** — §Əlavə A nə vaxt planlaşdırılır (sənədlər AZ qaldığı müddətdə istifadəçi razıdırmı)?

---

## Əlavə A — Backend mərhələsi (bu işdə İCRA OLUNMUR)

> Bu siyahı `MTK` API-yə icazə veriləndə tətbiq olunacaq. Frontend-də `Accept-Language` artıq göndəriləcəyi üçün əlavə frontend işi tələb olunmayacaq.

1. `AddRequestLocalization` (`az`, `ru`) + `SharedResource.resx/.az.resx/.ru.resx`
2. FluentValidation mesajları (~300) → resx
3. PDF/Excel/Word export servisləri (~30) → resx
4. **Şrift:** Lato/DejaVu embed — Linux Docker-də kiril üçün kritik (`Ə ş ç ü ö ğ ı` + `Ж ы ё` testi)
5. Fayl adlarının lokallaşdırılması (`Content-Disposition` RFC 5987)
6. **E-poçtlar:** fon işləyicilərində HTTP konteksti yoxdur → `User/Owner/Customer.PreferredLanguage` sahəsi + miqrasiya + şirkət defaultu
7. `ProblemDetails` və ümumi xəta mətnləri
8. `CultureInfo` rəqəm/tarix auditi
9. Keycloak: `messages_ru.properties`, `theme.properties` locales, `ui_locales`, client redirect URI-ləri
10. Xəbər məzmunu: `ArticleTranslation` cədvəli + admin tabları + API dil parametri
11. Assistant system prompt-a dil parametri

Təxmini: **10–14 iş günü**.
