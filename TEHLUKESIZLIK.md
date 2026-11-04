# Təhlükəsizlik auditi və tətbiq planı

Bu sənəd `SEO.md` və `KOMPONENTLESDIRME.md` ilə eyni üslubdadır: əvvəlcə **ölçülmüş vəziyyət**, sonra **problemlər**, sonra **mərhələli plan** və **qəbul meyarları**.

> Kontekst: Next.js 16.3.6 (App Router), React 19.2.8, Keycloak (PKCE), .NET API, Docker (`output: "standalone"`, non-root).
> Ölçmə tarixi: 2026-11. Canlı domen: `https://mtk.vahid.az`.

---

## 0. Xülasə

Saytın kodu ümumiyyətlə təmizdir (BBCode HTML render etmir, `dangerouslySetInnerHTML` yalnız statik mətn/JSON-LD üçün, `target="_blank"` linklərində `rel` var, Docker non-root işləyir). Lakin **HTTP səviyyəsində heç bir təhlükəsizlik başlığı yoxdur** və **framework-də kritik boşluqlar var**:

| # | Problem | Ciddilik | Təsir |
| --- | --- | --- | --- |
| 1 | `next@16.3.6` — 2 kritik + 2 yüksək CVE (RCE, SSRF, DoS) | 🔴 **Kritik** | Server ələ keçirilə bilər (xüsusən image optimization / `use cache`) |
| 2 | Heç bir təhlükəsizlik başlığı yoxdur (CSP, HSTS, X-Frame-Options, nosniff) | 🟠 Yüksək | Clickjacking, MIME sniffing, XSS-in təsiri |
| 3 | Access + refresh token `localStorage`-da | 🟠 Yüksək | İstənilən XSS → hesabın tam ələ keçirilməsi |
| 4 | `X-Powered-By: Next.js` | 🟡 Orta | Texnologiya barmaq izi |
| 5 | `theme` cookie `Secure` bayrağı olmadan yazılır | 🟡 Orta | Şifrələnməmiş kanalda cookie sızması (aşağı risk) |
| 6 | Public APK proxy-də rate limit yoxdur | 🟡 Orta | GitHub rate-limit-inin tükəndirilməsi / resurs sui-istifadəsi |
| 7 | CSP reporting, `security.txt`, avtomatik audit yoxdur | 🟢 Aşağı | Hadisə aşkarlanması zəifdir |

**Ən vacib addım:** `next`-i **16.4.5**-ə qaldırmaq (16.3.6-dakı kritik RCE-lər `>16.4.0`-da bağlanıb). Bu, başlıqlardan əvvəl gəlir.

> **Vəziyyət (2026-11):** Mərhələ 0–5 tətbiq olunub — `next@16.4.5`, bütün statik başlıqlar, CSP (default **report-only**, `CSP_ENFORCE=1` ilə enforcer), CSP report endpoint, `security.txt`, APK rate limit. Təfərrüat və ölçmələr §8-dədir. Aşağıdaki cədvəl audit anındaki vəziyyəti əks etdirir.

---

## 1. Metodika

- `npm audit` (bütün və yalnız production asılılıqları).
- `next.config.ts`, `Dockerfile`, `.dockerignore`, `.gitignore`, `package.json` oxundu.
- Autentifikasiya axını: `app/lib/auth/*`, `app/auth/callback/page.tsx`.
- XSS səthi: `dangerouslySetInnerHTML`, `innerHTML`, BBCode renderer, `safeUrl`, inline `<style>`/`<script>`, `style={{}}` sayı.
- Canlı (lokal production build) cavab başlıqları `curl -I` ilə ölçüldü.
- Next.js 16 sənədləri: `content-security-policy.md`, `proxy.md`, `headers.md`.
- **Aparılmayıb:** penetrasiya testi, Keycloak realm konfiqurasiyasının yoxlanması, WAF/DDoS qiymətləndirməsi.

---

## 2. Ölçülmüş vəziyyət

> **Qeyd:** bu bölmə **audit anındaki** vəziyyətdir. Tətbiq olunan dəyişikliklər və yoxlama nəticələri §8-dədir.

### 2.1 HTTP cavab başlıqları (audit anında)

`curl -I https://mtk.vahid.az/` ekvivalenti (lokal production build):

```
HTTP/1.1 200 OK
X-Powered-By: Next.js
Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate
Content-Type: text/html; charset=utf-8
```

| Başlıq | Vəziyyət |
| --- | --- |
| `Content-Security-Policy` | ❌ yoxdur |
| `Strict-Transport-Security` | ❌ yoxdur |
| `X-Content-Type-Options` | ❌ yoxdur |
| `X-Frame-Options` / `frame-ancestors` | ❌ yoxdur → **clickjacking açıqdır** |
| `Referrer-Policy` | ❌ yoxdur (brauzer default-u) |
| `Permissions-Policy` | ❌ yoxdur |
| `X-Powered-By` | ⚠️ açıqdır |
| `X-Robots-Tag` (yalnız panel) | ✅ var (SEO mərhələsindən) |

### 2.2 Autentifikasiya

- Axın: **Authorization Code + PKCE** (düzgün seçim), token mübadiləsi brauzerdə `auth.vahid.az` ilə.
- `sessionStorage["mtk_pkce_verifier"]` — düzgün (tab bağlananda silinir).
- `localStorage["mtk_auth_tokens"]` — **access + refresh + id token birlikdə** (`app/lib/auth/tokens.ts`).
- CSRF riski aşağıdır: API `Authorization: Bearer` başlığı ilə işləyir, cookie əsaslı sessiya yoxdur.
- Cookie: yalnız `theme=light|dark` (JS ilə yazılır, `samesite=lax`, **`secure` yoxdur**).

### 2.3 Asılılıqlar (`npm audit`)

Production (3 problem):

| Paket | Ciddilik | Qeyd |
| --- | --- | --- |
| `next` 16.3.6 | 🔴 critical | RCE (image optimization SVG), RCE (`use cache` typed arrays), SSRF, cache poisoning, DoS |
| `sharp` 0.35.4 | 🟠 high | librsvg CVE; Next-in transitive asılılığıdır |
| `source-map-js` | 🟠 high | Next-in transitive asılılığı |

Bütün ağac (dev daxil): 20 problem (1 critical, 3 high, 16 moderate) — moderate-lərin hamısı `eslint`/`minimatch`/`zod` (dev-only, production bundle-a düşmür).

Ən son `next`: **16.4.5**. Kritik elanlar `>=16.0.0 <=16.4.0` aralığını əhatə edir → 16.4.5 tələb olunur; qalanları `16.3.8`-də bağlanıb.

### 2.4 XSS səthi

| Yer | Qiymətləndirmə |
| --- | --- |
| `app/layout.tsx` — inline theme `<script>` | Statik sətir, istifadəçi məlumatı yoxdur. CSP nonce tələb edəcək. |
| `app/taqdimat/page.tsx` — JSON-LD | Statik obyekt, `<` qaçışı var. |
| `app/components/JsonLd.tsx` | `JSON.stringify` + `<` → `\u003c` — təhlükəsiz. |
| `app/components/BBCode.tsx` | HTML render etmir, React node qurur; `safeUrl` yalnız `http(s)`/`/`/`mailto` buraxır. ✅ |
| `app/components/AssistantMessageText.tsx` | `dangerouslySetInnerHTML` **işlədilmir** (kodda qeyd var). ✅ |
| `style={{...}}` | **91 istifadə / 42 fayl** — sərt `style-src` (nonce) bunları bloklayar |
| `app/global-error.tsx` | inline `<style>` — sərt `style-src` üçün istisna lazımdır |
| `iframe` | `SignedDocuments` → `blob:` URL; YouTube pleyeri `https://www.youtube.com` |

Nəticə: **`script-src` sərt (nonce + `strict-dynamic`), `style-src` isə `'unsafe-inline'`** olmalıdır — əks halda 42 faylda görünüş pozulur.

### 2.5 Container və konfiqurasiya

| Yoxlama | Nəticə |
| --- | --- |
| Docker `USER` | ✅ `nextjs` (uid 1001), non-root |
| `.dockerignore` | ✅ `.env`, `.env*.local` xaric edilir |
| `.gitignore` | ✅ `.env*`, `*.pem` |
| `output: "standalone"` | ✅ minimal runtime |
| `poweredByHeader` | ❌ default `true` |
| Server Actions | istifadə olunmur (`"use server"` yoxdur) → Server Actions DoS advisory-si praktiki olaraq tətbiq olunmur |
| `next/image` remote patterns | yoxdur → Image Optimization SSRF/RCE zəif təsirlidir, lakin upgrade yenə vacibdir |

### 2.6 Public API route-ları

| Route | Risk |
| --- | --- |
| `GET /api/apk` | GitHub-dan APK stream edir; sabit URL (SSRF yoxdur), `no-store`, 15 s timeout. Rate limit yoxdur. |
| `GET /api/apk/latest` | 10 dəq yaddaş keşi, `public, max-age=600`. |

---

## 3. Problemlər (prioritetlə)

### P1 — dərhal

**P1.1 Framework CVE-ləri.** ✅ **Həll olundu (Mərhələ 0):** `next@16.4.5`. Xüsusən:
- `GHSA-2464-fhr4-w9xw` — Image Optimization API-də autentifikasiyasız RCE (SVG).
- `GHSA-673q-mjm6-r5xr` — `use cache` funksiyalarında autentifikasiyasız RCE.
- `GHSA-cjq9-62q9-8jv4` — SSRF, `GHSA-p3m5-59mp-jv5r` — Server Actions DoS.
- `GHSA-4jqv-mc3x-m676`, `GHSA-mcj8-r9mp-w47p` — SSG/ISR cache poisoning.

**P1.2 Clickjacking.** ✅ **Həll olundu (Mərhələ 1):** `X-Frame-Options: DENY` + CSP `frame-ancestors 'none'`.

**P1.3 CSP yoxdur.** ✅ **Həll olundu (Mərhələ 2–3):** report-only default, `CSP_ENFORCE=1` ilə enforcer.

### P2 — yaxın dövrdə

**P2.1 Token saxlama.** ⚠️ **Qismən:** CSP + qısa token ömrü ilə risk azaldılır; `localStorage` hələ də istifadə olunur. BFF + `httpOnly` cookie uzunmüddətli həlldir (Mərhələ 4).
**P2.2 HSTS yoxdur.** ✅ **Həll olundu (Mərhələ 1).**
**P2.3 `Permissions-Policy` yoxdur.** ✅ **Həll olundu (Mərhələ 1).**
**P2.4 `X-Powered-By`.** ✅ **Həll olundu (Mərhələ 1, `poweredByHeader: false`).**
**P2.5 `theme` cookie `Secure` deyil.** ✅ **Həll olundu (Mərhələ 4):** yalnız HTTPS-də `Secure`.
**P2.6 Public APK proxy.** ✅ **Həll olundu (Mərhələ 5):** IP üzrə dəqiqədə 20 sorğu.

### P3 — tamamlayıcı

- CSP report endpoint-i yoxdur (pozuntular görünmür).
- `/.well-known/security.txt` yoxdur.
- CI-də `npm audit --omit=dev` və Dependabot/Renovate yoxdur.
- `Permissions-Policy`-də `interest-cohort` **köhnəlib** (FLoC ləğv edilib) — saxlanması zərərsizdir, amma mənasızdır.
- Referrer siyasəti xarici linklər üçün `rel="noreferrer"` ilə tamamlanmır (kritik deyil).

---

## 4. `routeRules` → Next.js xəritəsi

Göndərilən konfiqurasiya **Nuxt/Nitro** sintaksisidir; Next.js-də birbaşa qarşılığı yoxdur. Xəritə:

| Nuxt `routeRules` | Next.js qarşılığı | Qeyd |
| --- | --- | --- |
| `'/**'` | `source: "/:path*"` (`headers()`) | Bütün yollar |
| `prerender: true` | default statik render / `export const dynamic = "force-static"` | **Bu layihədə tətbiq olunmur**: `APP_URL`/Keycloak env runtime-dadır və auth səhifələri prerender olunmamalıdır |
| `headers: { ... }` | `next.config.ts` → `async headers()` | Statik başlıqlar üçün ən sadə yol |
| (dinamik nonce tələb edən CSP) | `proxy.ts` | Yalnız proxy per-request nonce yarada bilər |

> ⚠️ `prerender: true`-nu `/panel` və `/auth` üzərində işlətmək **təhlükəsizlik riskidir** (autentifikasiya olunmuş HTML-in statik keşlənməsi). Bu layihədə bütün sayt `force-dynamic`-dir — bu, SEO baxımından güzəştdir, təhlükəsizlik baxımından düzgündür.

---

## 5. Mərhələli plan

### Mərhələ 0 — Asılılıqların yenilənməsi (təcili, ≈1 saat)

```bash
npm install next@16.4.5 eslint-config-next@16.4.5
npm dedupe
npm audit --omit=dev
npx tsc --noEmit && npx eslint app && npm run build
```

**Qəbul:**
- `npm audit --omit=dev` → `next` və `sharp` üzrə 0 critical/high.
- `npm run build` → keçir; əsas səhifələr (`/`, `/panel`, `/xeberler/[id]`) 200 verir.
- `next` versiyası `package.json`-da `^16.4.5` (və ya dəqiq `16.4.5`) kimi sabitlənib.

> `eslint-config-next`-i də eyni versiyaya qaldırmaq lazımdır — əks halda lint qaydaları uyğunsuz ola bilər.

---

### Mərhələ 1 — Statik təhlükəsizlik başlıqları (≈1 saat)

`next.config.ts`-ə əlavə:

```ts
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Panel iframe içində göstərilmirsə DENY düzgündür (CSP frame-ancestors ilə eyni).
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    // interest-cohort köhnəlib (FLoC ləğv edilib); siyahıya salmağa ehtiyac yoxdur.
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  // Yalnız HTTPS üzərində məna kəsb edir. includeSubDomains-i BÜTÜN subdomenlər
  // (auth.vahid.az, api...) HTTPS olduqdan sonra əlavə et.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  // Keycloak popup/redirect axını yoxdur → same-origin təhlükəsizdir.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false, // X-Powered-By başlığını silir
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/panel/:path*", headers: [NOINDEX_HEADER] },
      { source: "/panel-preview/:path*", headers: [NOINDEX_HEADER] },
      { source: "/auth/:path*", headers: [NOINDEX_HEADER] },
    ];
  },
};
```

**Qəbul:** `curl -sI https://<domen>/` bütün 7 başlığı göstərir; `X-Powered-By` yoxdur.

> **HSTS xəbərdarlığı:** `includeSubDomains` səhv subdomenlə (məs. yalnız HTTP ilə işləyən daxili servis) birlikdə həmin servisi tamamilə sıradan çıxara bilər. Bütün `*.vahid.az` hostlarının HTTPS dəstəklədiyini yoxla; `preload` əlavə etmə (geri qaytarılması çətindir).

---

### Mərhələ 2 — CSP: Report-Only (≈2–4 saat)

`proxy.ts` (Next 16-da `middleware.ts`-in adı dəyişib — **proxy**):

```ts
import { NextResponse, type NextRequest } from "next/server";

function originOf(value: string | undefined) {
  if (!value) return "";
  try {
    return new URL(value).origin;
  } catch {
    return "";
  }
}

function buildCsp(nonce: string, isDev: boolean) {
  const api = originOf(process.env.NEXT_PUBLIC_API_URL);
  const auth = originOf(process.env.KEYCLOAK_URL);
  const connect = ["'self'", api, auth].filter(Boolean).join(" ");
  // Şəkillər: öz host, data/blob, HTTPS (BBCode xəbər şəkilləri istənilən hostdan
  // gələ bilər) və API host-u (dev-də http ola bilər).
  const img = ["'self'", "data:", "blob:", "https:", api].filter(Boolean).join(" ");

  return [
    "default-src 'self'",
    // Nonce + strict-dynamic: Next öz skriptlərinə nonce verir, YouTube API skripti
    // etibarlı bundle tərəfindən yaradıldığı üçün keçir.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // 42 faylda style={{}} və global-error-da inline <style> var → məcburi güzəşt.
    "style-src 'self' 'unsafe-inline'",
    `img-src ${img}`,
    "font-src 'self'",
    `connect-src ${connect}`,
    "frame-src 'self' blob: https://www.youtube.com https://www.youtube-nocookie.com",
    "media-src 'self' blob: https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "worker-src 'self' blob:",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV !== "production";
  const csp = buildCsp(nonce, isDev);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  // `CSP_ENFORCE=1` olana qədər yalnız hesabat rejimi (heç nə bloklanmır).
  const headerName =
    process.env.CSP_ENFORCE === "1"
      ? "Content-Security-Policy"
      : "Content-Security-Policy-Report-Only";
  response.headers.set(headerName, csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
```

**Vacib əlavə:** `app/layout.tsx`-dəki inline theme skriptinə nonce verilməlidir, əks halda enforcer rejimində tema skripti bloklanacaq:

```tsx
import { headers } from "next/headers";

const nonce = (await headers()).get("x-nonce") ?? undefined;

<script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeScript }} />
```

**Qəbul (report-only):**
- Brauzer konsolunda `Content Security Policy` pozuntusu **yoxdur** (və ya yalnız gözlənilən/style ilə bağlı olanlar).
- Login → panel → xəbər səhifəsi → video pleyer → sənəd önizləməsi (`iframe blob:`) işləyir.
- CSP başlığı `curl -sI` ilə görünür (`...-Report-Only`).

---

### Mərhələ 3 — CSP: Enforce (≈1 gün müşahidədən sonra)

`CSP_ENFORCE=1` mühit dəyişəni ilə enforcer rejimə keçid. Mərhələli:

1. Yalnız `/` və ictimai səhifələrdə (matcher-i daralt).
2. Sonra `/panel` və `/auth`.
3. Ən sonda bütün sayt.

**Qəbul:** 3 gün ərzində kritik pozuntu yoxdur; login/logout, video, sənəd önizləməsi, xəbər şəkilləri işləyir.

---

### Mərhələ 4 — Autentifikasiya hardening (≈1–3 gün)

**Qısa müddət (kiçik dəyişikliklər):**
- Keycloak-da access token ömrünü qısalt (məs. 5 dəq) və refresh token rotation-u aktiv et.
- Refresh token müddətini biznes tələbinə uyğun məhdudlaşdır.
- `theme` cookie-ni `Secure` ilə yaz (yalnız HTTPS-də).

**Uzun müddət (arxitektura, ayrıca layihə):** BFF (Backend-for-Frontend) modeli —
- Tokenlər `httpOnly; Secure; SameSite=Lax` cookie-də saxlanılır, brauzer JS-i onları görmür.
- API çağırışları `/api/bff/*` proxy route-larından keçir.
- Bu halda CSRF müdafiəsi (double-submit token və ya `Origin` yoxlaması) əlavə olunmalıdır.

> BFF olmadan `localStorage` qərarı **CSP ilə birlikdə** müdafiə olunur. Ona görə Mərhələ 2–3 bitməmiş BFF-ə keçməyin mənası azdır.

---

### Mərhələ 5 — Monitorinq və proses (davamlı)

1. **CSP report endpoint-i:** `app/api/csp-report/route.ts` — `POST` gövdəsini loga yaz (şəxsi məlumat filtrləməklə), `report-to`/`report-uri` ilə birləşdir.
2. **`security.txt`:** `public/.well-known/security.txt` (əlaqə e-poçtu, `Expires`).
3. **CI:** `npm audit --omit=dev --audit-level=high` build-dən əvvəl; Dependabot/Renovate həftəlik.
4. **Deploy yoxlaması:** hər buraxılışda `curl -sI` ilə başlıqların mövcudluğu.
5. **APK proxy:** IP/UA əsaslı sadə rate limit (məs. dəqiqədə 10) və ya `Cache-Control` ilə CDN keşi.

---

## 6. Yoxlama protokolu

```powershell
# Başlıqlar
curl.exe -sI https://mtk.vahid.az/ | Select-String "Content-Security|Strict-Transport|X-Frame|X-Content|Referrer|Permissions|X-Powered"

# CSP report-only/enforce
curl.exe -sI https://mtk.vahid.az/ | Select-String "Content-Security-Policy"

# Panel hələ də noindex-dir
curl.exe -sI https://mtk.vahid.az/panel | Select-String "X-Robots-Tag"

# Asılılıqlar
npm audit --omit=dev
```

Əl ilə (brauzer):
1. DevTools → Console → CSP pozuntusu olmamalıdır.
2. Login → panel → təqvim → sənəd önizləməsi (PDF iframe) → video pleyer.
3. Xəbər səhifəsi: şəkillər (API host-undan) yüklənir.
4. `view-source:` → JSON-LD blokları görünür (CSP onları bloklamamalıdır).

Xarici qiymətləndirmə: `securityheaders.com` (hədəf: **A**), `observatory.mozilla.org`.

---

## 7. Yoxlama siyahısı (yeni funksiya üçün)

- [ ] Yeni xarici domen (API, CDN, iframe) əlavə olunubsa, CSP-də uyğun direktiv yenilənib
- [ ] İstifadəçi mətnini `dangerouslySetInnerHTML` ilə render etmirsən
- [ ] Yeni `<script>`/`<style>` inline-dursa, nonce və ya CSS faylı istifadə olunub
- [ ] `target="_blank"` linklərində `rel="noopener noreferrer"` var
- [ ] Yeni route həssas məlumat qaytarırsa, auth/rol yoxlaması serverdədir
- [ ] Yeni asılılıq `npm audit`-dən keçir
- [ ] Yeni public API route-unda input validasiyası və rate limit var

---

## 8. Mərhələ jurnalı

> Hər mərhələdən sonra `SEO.md` §9 formatında yenilənir.

- [x] Mərhələ 0 — **`next` 16.3.6 → 16.4.5, `eslint-config-next` 16.4.5**; `sharp` 0.35.4 → 0.35.5, `source-map-js` yeniləndi.
  - `npm audit --omit=dev` → **0 problem** (əvvəl: 1 critical, 2 high).
  - Qalan 16 moderate yalnız dev asılılıqlarındadır (`eslint`/`minimatch`/`zod`).
  - `npx tsc --noEmit` → 0; `npm run build` → `✓ Compiled successfully`.
- [x] Mərhələ 1 — statik başlıqlar (`next.config.ts`):
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` (kamera/mikrofon/GPS/ödəniş/USB bağlı), `Strict-Transport-Security` (`max-age=31536000; includeSubDomains`), `Cross-Origin-Opener-Policy: same-origin`, `X-DNS-Prefetch-Control: off`.
  - `poweredByHeader: false` → `X-Powered-By` yox oldu.
  - **Yoxlama:** `curl -I /` bütün 7 başlığı göstərir; `X-Powered-By` yoxdur.
- [x] Mərhələ 2 — CSP **Report-Only** (`proxy.ts`, Next 16-nın yeni adı):
  - Per-request nonce (`crypto.randomUUID()` → base64), `x-nonce` request başlığı, `script-src` = `'self' 'nonce-…' 'strict-dynamic'` (+ dev-də `'unsafe-eval'`).
  - `connect-src` `NEXT_PUBLIC_API_URL` və `KEYCLOAK_URL` origin-lərindən qurulur; `img-src` `https:` + API hostu; `frame-src` `blob:` + YouTube; `style-src 'unsafe-inline'` (91 `style={{}}` və `global-error` inline stili səbəbindən).
  - `app/layout.tsx` inline theme skriptinə `nonce` verildi (Next öz skriptlərinə nonce-u avtomatik qoyur).
  - `Dockerfile` runner mərhələsinə `NEXT_PUBLIC_API_URL` ARG/ENV əlavə olundu — CSP runtime-da API hostunu görsün.
  - **Yoxlama:** `curl -I /` → `content-security-policy-report-only` + nonce; HTML-də theme skripti **eyni nonce** ilə (22 skriptdə ümumi).
- [x] Mərhələ 3 — enforce keçidi hazır: `CSP_ENFORCE=1` olduqda başlıq `Content-Security-Policy` kimi göndərilir. **Default report-only-dir** (brauzer yoxlaması tələb olunur).
  - **Yoxlama:** `CSP_ENFORCE=1` ilə `curl -I /` → `content-security-policy` başlığı.
- [x] Mərhələ 4 — autentifikasiya hardening (qismən):
  - `theme` cookie artıq yalnız HTTPS-də `Secure` bayrağı ilə yazılır.
  - **Açıq:** Keycloak access/refresh token ömrü və rotation (realm konfiqurasiyası — bu repodan kənar), BFF + `httpOnly` cookie (ayrıca layihə).
- [x] Mərhələ 5 — monitorinq:
  - `app/api/csp-report/route.ts` — `report-uri` qəbul edir, yalnız direktiv + ilk 200 simvolu loga yazır (şəxsi məlumat yoxdur), 20 KB limit.
  - `public/.well-known/security.txt` — əlaqə, `Expires`, `Canonical`, `Policy`.
  - `app/api/apk/route.ts` — IP üzrə dəqiqədə 20 sorğu limiti (429 + `Retry-After`), yaddaş təmizləmə ilə.
  - **Yoxlama:** `POST /api/csp-report` → 204 və log sətri `[csp] {"directive":"script-src",...}`; `GET /.well-known/security.txt` → 200 `text/plain`.
  - **Aparılmayıb:** APK limitinin canlı yük testi (hər sorğu GitHub-dan böyük fayl axıdır) — məntiq kod səviyyəsində yoxlanılıb.
- [ ] Mərhələ 6 (yeni) — **CSP-ni enforcer rejimə keçirmək**: real brauzerdə login → panel → sənəd önizləməsi → video pleyer → xəbər şəkilləri yoxlanmalı, sonra `CSP_ENFORCE=1` istehsalda qoşulmalı.
- [ ] CI-də `npm audit --omit=dev --audit-level=high` və Dependabot/Renovate (repo-da CI konfiqurasiyası yoxdur).

---

### Əlavə A — Başlıqların qısa izahı

| Başlıq | Nə edir | Nə üçün lazımdır |
| --- | --- | --- |
| `Content-Security-Policy` | Hansı mənbələrin skript/stil/şəkil/iframe yükləyə biləcəyini müəyyən edir | XSS-in əsas müdafiəsi |
| `Strict-Transport-Security` | Brauzerə "bu domenə yalnız HTTPS ilə qoşul" deyir | MITM, SSL stripping |
| `X-Content-Type-Options: nosniff` | MIME sniffing-i söndürür | Yanlış tip ilə skript icrası |
| `X-Frame-Options` / `frame-ancestors` | Səhifənin iframe-də göstərilməsini qadağan edir | Clickjacking |
| `Referrer-Policy` | Xarici saytlara hansı referrer məlumatının getdiyini idarə edir | Məlumat sızması |
| `Permissions-Policy` | Kamera, mikrofon, GPS və s. API-ləri söndürür | Lazımsız icazələr |
| `Cross-Origin-Opener-Policy` | `window.opener` əlaqəsini kəsir | Cross-window hücumlar |
| `X-Powered-By` (silmək) | Framework versiyasını gizlədir | Barmaq izi azalır |
