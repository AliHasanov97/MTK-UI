# MTK-UI

**Mənzil-Tikinti Kooperativi (MTK)** idarəetmə sisteminin frontend hissəsi. Next.js (App Router) və React əsasında qurulub; autentifikasiya üçün **Keycloak**, bütün iş məlumatları üçün isə [MTK API](https://github.com/AliHasanov97/MTK-api) (.NET backend) ilə işləyir.

## Texnologiyalar

- **Next.js 16** (App Router, Turbopack, `output: "standalone"`)
- **React 19** + **TypeScript 5**
- **next-intl 4** — çoxdillilik və lokalizə olunmuş naviqasiya
- **Tailwind CSS 4** (PostCSS) + komponent-spesifik CSS
- **ESLint 9** (`eslint-config-next`)
- **Keycloak** — OpenID Connect, Authorization Code + PKCE
- **Node.js 22** (Docker image `node:22-alpine`)

## Əsas imkanlar

### Çoxdillilik

Sayt **4 dildə** işləyir, hər biri URL prefiksi ilə:

| Dil | Kod | URL nümunəsi |
|---|---|---|
| Azərbaycan (default) | `az` | `/az/panel` |
| Rus | `ru` | `/ru/panel` |
| Qazax | `kk` | `/kk/panel` |
| İngilis | `en` | `/en/panel` |

- Bütün səhifələr və panel `/[lang]/...` altındadır (`localePrefix: "always"`).
- Dil seçicidə bayraqlar (inline SVG) və **dillərin öz adları** göstərilir: `Azərbaycanca`, `English`, `Русский`, `Қазақша`. Sıra: AZ → EN → RU → KK.
- Lüğətlər `messages/<dil>/*.json` fraqmentlərində saxlanılır və `npm run i18n:build` ilə `messages/<dil>.json` fayllarına yığılır. `az` mənbə dildir; digər dillər ona tip səviyyəsində bağlıdır.
- `npm run i18n:check` açarların tamlığını, boş mətn olmamasını və ICU parametrlərinin (`{name}`, `{count, plural, ...}`) uyğunluğunu yoxlayır. Hazırda **2705 açar × 4 dil**.
- Yeni dil əlavə etmək üçün: `i18n/routing.ts` siyahısına kodu yazın, `messages/<kod>/` fraqmentlərini yaradın, `LangSwitcher` bayrağı/adı, həmçinin `layout.tsx`, `seo.ts`, `schema.ts`, `roleConstants.ts`, `content.ts`, `guides.ts`, `video.ts`, `global-error.tsx`, `global-not-found.tsx` uyğunlaşdırmasını əlavə edin.

### İctimai sayt

- `/` → `/az` yönləndirilməsi
- Ana səhifə, **Sistem** (`/system`), **Təlimatlar** (`/guides`, `/guides/[modul]`), **Xəbərlər** (`/news`, `/news/[id]`, yalnız cari dildəki məqalələr), **Haqqımızda** (`/about`), **FAQ** (`/faq`), **Əlaqə** (`/contact`), **Video təqdimat** (`/presentation`), **Məxfilik** (`/privacy`)
- Video təqdimat YouTube IFrame API ilə xüsusi pleyerdə göstərilir; təlimat videoları tam təqdimatın müvafiq hissəsindən (`start` saniyəsi ilə) və ya ayrıca videodan istifadə edir (`app/[lang]/video.ts`). Posterlər `public/video/` qovluğundadır, MP4 faylları repoya daxil edilmir.
- Android tətbiq: `public/apk/mtk-app.apk`, versiya `public/apk/version.txt` və ya `APK_VERSION` env dəyişəni ilə; `/api/apk` (307 yönləndirmə) və `/api/apk/latest` (JSON metadata) route-ları.

### Panel (`/[lang]/panel`)

Rol əsaslı tək panel. Sol menyu istifadəçinin roluna uyğun bölmələri göstərir:

| Modul | Marşrutlar | Əhatə |
|---|---|---|
| Ümumi baxış | `/panel` | Rol üzrə modul kartları və qısayollar |
| Binalar və mənzillər | `/panel/buildings`, `/list`, `/building/[id]`, `/apartment/[id]`, `/garages`, `/garage/[id]`, `/owners`, `/owners/[id]` | Bina, mənzil tipləri, mənzil, qaraj, sahib, mülkiyyət tarixçəsi, izometrik sxem |
| İnventar və anbar | `/panel/inventory/warehouse`, `/materials/[id]`, `/receipts`, `/issues/[id]` | Qalıqlar, minimum ehtiyat, materiallar, qaimələr, çıxarış sənədləri, jurnal |
| Maliyyə | `/panel/finance`, `/payments`, `/expenses`, `/extra-income`, `/tariffs`, `/charges/[id]`, `/payroll`, `/vacation-pays` | Ödənişlər, xərclər, əlavə gəlirlər, tariflər, hesablar, əmək haqqı, məzuniyyət ödənişləri |
| Müqavilələr | `/panel/contracts`, `/[id]` | Müqavilələr, xidmətlər, müddət, statuslar, PDF |
| Müştərilər / Tədarükçülər | `/panel/customers`, `/[id]`, `/panel/vendors`, `/[id]` | Reyestr, borclar, ödənişlər, balans |
| Borclar | `/panel/debts`, `/panel/debts/vendors` | Açıq borclar, hesab generasiyası, bölgülər |
| Tranzaksiyalar | `/panel/transactions` | Gəlir/xərc jurnalı, sənəd və qəbz modalı |
| Hesabatlar | `/panel/reports`, `/overview` | İllik ödəniş qrafiki (Excel ixracı), aylıq maliyyə hesabatı (PDF) |
| Müraciətlər | `/panel/appeals`, `/[id]` | Müraciət yaratma, status, prioritet, təyinat, şərhlər |
| HR | `/panel/hr/employees`, `/requests`, `/orders`, `/timesheet`, `/calendar`, `/dictionaries`, `/employees/[id]` | İşçilər, ərizələr, əmrlər, tabel, istehsalat təqvimi, lüğətlər, PDF/Word sənədləri |
| İdentifikasiya və audit | `/panel/users`, `/roles`, `/groups`, `/audit`, `/administration` | İstifadəçilər, rollar, qruplar, audit jurnalı, şirkət profili |
| Xəbərlər / Profil | `/panel/news`, `/panel/profile`, `/panel/profile` | Xəbər redaktoru (4 dil), sənəd əlavələri; sakinin şəxsi paneli |

Əlavə olaraq:

- **AI köməkçi** — bütün səhifələrdə açılan çat vidceti; səsli giriş (`Web Speech API`), təsdiq dialoqu, PDF/tübbirtek yükləmə. Cavablar backend-in `/api/assistant/chat` endpoint-indən gəlir və interfeys dilinə uyğun olur.
- **Mövzu** — işıqlı/tünd rejim cookie + `localStorage` ilə saxlanılır, `<html data-theme>` ilə serverdə tətbiq olunur.
- **Auth** — Keycloak ilə Authorization Code + PKCE (`mtk-web` public client), token-lər `localStorage`-də, vaxtı bitməzdən əvvəl avtomatik refresh, Keycloak account/logout axını. Giriş callback-i lokalizə olunub: `/{lang}/auth/callback`.
- **Rol əsaslı giriş** — `realm_access.roles` əsasında: `admin`, `building-manager`, `accountant`, `owner`, `employee`.

### SEO və routing

- Səhifə üzrə metadata, canonical, `hreflang` (`az`, `ru`, `kk`, `en` + `x-default`), Open Graph/Twitter (`og:locale` uyğun olaraq `az_AZ`, `ru_RU`, `kk_KZ`, `en_US`).
- `app/sitemap.ts` — bütün statik səhifələr, təlimatlar və dillər üzrə xəbərlər; `app/robots.ts` — panel/auth/api üçün `Disallow`.
- JSON-LD: `Organization`, `WebSite`, `BreadcrumbList`, `FAQPage`, `NewsArticle`.
- Köhnə Azərbaycanca URL-lər (`/telimat/...`, `/xeberler/...`, `/panel/binalar/...` və s.) `next.config.ts`-də 308 redirect ilə yeni ingilis seqmentlərinə yönləndirilir.
- Panel, preview və auth səhifələri `X-Robots-Tag: noindex, nofollow` alır.

### Təhlükəsizlik

- `proxy.ts` hər sorğu üçün nonce yaradır və CSP başlığını yazır. Default rejim `Content-Security-Policy-Report-Only`-dir; `CSP_ENFORCE=1` ilə məcburi rejimə keçir. Pozuntular `/api/csp-report` route-una report olunur.
- `next.config.ts` statik başlıqlar: `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, HSTS, COOP.
- API çağırışları birbaşa brauzerdən `Authorization: Bearer <token>` və `Accept-Language` başlığı ilə gedir (`app/[lang]/lib/api/client.ts`).

## Tələb olunanlar

- Node.js 22 (Docker image `node:22-alpine` istifadə edir)
- İşlək [MTK API](https://github.com/AliHasanov97/MTK-api) backend-i və onun Keycloak/PostgreSQL/RabbitMQ infrastrukturu

## Quraşdırma

```bash
npm install
```

Layihənin kökündə `.env.local` yaradın:

```env
# Keycloak / auth (runtime, server tərəfi)
KEYCLOAK_URL=http://localhost:8080/
KEYCLOAK_REALM=mtk
KEYCLOAK_CLIENT_ID=mtk-web
APP_URL=http://localhost:3000/

# Backend API (build zamanı client bundle-a yazılır)
NEXT_PUBLIC_API_URL=http://localhost:5000/

# İstəyə bağlı — SEO təsdiqləri
# NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
# NEXT_PUBLIC_BING_SITE_VERIFICATION=

# CSP: default report-only; 1 = enforcement
# CSP_ENFORCE=1

# APK versiyası (public/apk/version.txt-dən üstündür)
# APK_VERSION=
```

| Dəyişən | Məcburi | Təyinat |
|---|---|---|
| `KEYCLOAK_URL` | yox (default `http://localhost:8080/`) | Keycloak base URL |
| `KEYCLOAK_REALM` | yox (default `mtk`) | Realm adı |
| `KEYCLOAK_CLIENT_ID` | yox (default `mtk-web`) | Public OIDC client |
| `APP_URL` | istehsalda bəli | Saytın public ünvanı; callback, canonical, sitemap, OG URL-ləri üçün |
| `NEXT_PUBLIC_API_URL` | bəli | MTK API base URL (Docker-də **build argument**) |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | yox | Google Search Console təsdiqi |
| `NEXT_PUBLIC_BING_SITE_VERIFICATION` | yox | Bing təsdiqi |
| `CSP_ENFORCE` | yox | `1` → CSP məcburi rejim; əks halda report-only |
| `APK_VERSION` | yox | APK versiya sətri; yoxdursa `public/apk/version.txt` oxunur |

> İstehsalda `APP_URL` saytın public ünvanı olmalıdır (məs. `https://mtk.vahid.az/`). `NEXT_PUBLIC_*` dəyərləri build zamanı bundle-a yazıldığı üçün konteyner build-ində təmin edilməlidir.

Dev serveri işə salın:

```bash
npm run dev
```

`http://localhost:3000` avtomatik olaraq `http://localhost:3000/az` ünvanına yönləndirir. `predev` və `prebuild` skriptləri lüğətləri avtomatik yığır.

## Keycloak konfiqurasiyası

`mtk-web` **public** client üçün:

- Standard flow (Authorization Code) + **PKCE (S256)** aktiv olmalıdır
- Valid redirect URIs: `http://localhost:3000/*` (və ya dəqiq `http://localhost:3000/*/auth/callback`)
- Valid post logout redirect URIs: `http://localhost:3000/*`
- Web origins: `http://localhost:3000`
- Access token-ə `mtk-auth` audience əlavə olunmalıdır (backend `Authentication:Audience` ilə uyğun olsun)
- Realm rolları: `admin`, `building-manager`, `accountant`, `owner`, `employee`

Tam təlimat: [MTK API — KEYCLOAK-SETUP.md](https://github.com/AliHasanov97/MTK-api/blob/master/KEYCLOAK-SETUP.md).

## Layihə strukturu

```
app/
  [lang]/
    page.tsx                # landing
    about|contact|faq|system|presentation|privacy/
    guides/                 # təlimat siyahısı və [modul]
    news/                   # xəbərlər və [id]
    auth/callback/          # Keycloak callback (PKCE token mübadiləsi)
    panel/                  # bütün panel səhifələri və modullar
    components/             # sayt + panel komponentləri (LangSwitcher, Assistant, ...)
    lib/                    # api/ klientləri, auth/, format.ts, schema.ts, seo.ts
    content.ts              # ictimai sayt məzmunu (az/ru/kk/en)
    guides.ts               # 12 modul üzrə yazılı təlimatlar (az/ru/kk/en)
    video.ts                # video ID-ləri, posterlər, mətnlər (az/ru/kk/en)
    layout.tsx              # locale, metadata, theme, provider-lər
  api/                      # /api/apk, /api/apk/latest, /api/csp-report
  sitemap.ts, robots.ts
  global-error.tsx, global-not-found.tsx
i18n/                       # routing.ts, request.ts, navigation.ts, messages.ts
messages/
  az|ru|kk|en/*.json        # lüğət fraqmentləri (mənbə)
  az.json|ru.json|kk.json|en.json  # build nəticəsi (birbaşa redaktə etməyin)
scripts/                    # i18n-build.mjs, i18n-check.mjs, gen-dark-panel.mjs
lib/                        # site.ts (SITE_URL), apkRelease.ts, apkPaths.ts
public/                     # logo, og-image, fonts, apk/, video/, .well-known/
proxy.ts                    # next-intl routing + CSP nonce/başlıqları
next.config.ts              # redirect-lər, başlıqlar, standalone output
```

## Skriptlər

```bash
npm run dev          # dev server (predev: i18n:build)
npm run build        # production build (prebuild: i18n:build)
npm run start        # production server
npm run lint         # ESLint
npm run i18n:build   # messages/<dil>/*.json → messages/<dil>.json
npm run i18n:check   # lüğətlərin tamlığı və ICU parametrləri
```

## Docker / deploy

`Dockerfile` çoxmərhələlidir (`node:22-alpine`; `npm ci` → `npm run build` → `standalone` runtime, non-root `nextjs` istifadəçisi, port `3000`).

```bash
docker build --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/ -t mtk-ui .

docker run -d --name mtk-ui -p 3000:3000 \
  -e KEYCLOAK_URL=https://auth.example.com/ \
  -e KEYCLOAK_REALM=mtk \
  -e KEYCLOAK_CLIENT_ID=mtk-web \
  -e APP_URL=https://mtk.example.com/ \
  mtk-ui
```

- `NEXT_PUBLIC_API_URL` **build argument** kimi verilməlidir.
- `KEYCLOAK_*`, `APP_URL`, `CSP_ENFORCE`, `APK_VERSION` runtime env-ləridir.
- `output: "standalone"` sayəsində runtime yalnız `.next/standalone`, `.next/static` və `public/` lazımdır.

## Əlaqəli sənədlər və layihələr

- Backend API: [AliHasanov97/MTK-api](https://github.com/AliHasanov97/MTK-api) — .NET 9 modular monolith, Keycloak, PostgreSQL, RabbitMQ, Redis, Cloudflare R2
- `I18N-PLAN.md` — çoxdillilik planı
- `SEO.md`, `SEO-HESABAT.md` — SEO qərarları
- `TEHLUKESIZLIK.md` — təhlükəsizlik (CSP, başlıqlar, nonce)
- `KOMPONENTLESDIRME.md`, `KOD-TEKRARI.md`, `PANEL-I18N.md` — komponent və kod qaydaları
