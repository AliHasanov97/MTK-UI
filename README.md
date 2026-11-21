# MTK-UI

Mənzil-Tikinti Kooperativi (MTK) idarəetmə sisteminin frontend hissəsi. Next.js (App Router) üzərində qurulub, giriş üçün Keycloak-dan, məlumatlar üçün isə ayrıca [MTK API](https://github.com/AliHasanov97/MTK) (.NET backend) layihəsindən istifadə edir.

## Tərkib

- **Landing səhifə** — sistemin təqdimatı, "Daxil ol" düyməsi.
- **Giriş (auth)** — Keycloak ilə Authorization Code + PKCE axını (public client). Access token bitməzdən əvvəl fonda avtomatik yenilənir (refresh token ilə), istifadəçi sistemdən çıxarılmır.
- **Panel** (`/panel`) — rol əsaslı, tək panel. Sol menyu istifadəçinin roluna görə fərqli bölmələr göstərir:
  - **Binalar və mənzillər** — MTK API-nin Buildings modulu ilə canlı işləyir.
  - **Hesablar / Maliyyə / Müraciətlər** — hazırda placeholder (backend-də uyğun modullar hələ yazılmayıb).
  - **İstifadəçilər / Rollar / Qruplar / Audit qeydləri** — MTK API-nin Identity modulu ilə canlı işləyir (yalnız İdarəçi rolu üçün görünür).

## Tələb olunanlar

- Node.js 20+
- İşləyən [MTK API](https://github.com/AliHasanov97/MTK) backend-i və onun Keycloak/Postgres infrastrukturu (bax: həmin repo-nun README-si)

## Quraşdırma

```bash
npm install
```

Layihənin kökündə `.env.local` faylı yaradın:

```bash
KEYCLOAK_URL=http://localhost:8080/
KEYCLOAK_REALM=mtk
KEYCLOAK_CLIENT_ID=mtk-web
APP_URL=http://localhost:3000/
NEXT_PUBLIC_API_URL=http://localhost:5000/

# İstəyə bağlı (SEO): Search Console / Bing təsdiq kodları.
# NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
# NEXT_PUBLIC_BING_SITE_VERIFICATION=

# CSP rejimi: default report-only. `1` → enforcer (yalnız brauzer yoxlamasından sonra).
# CSP_ENFORCE=1

# Android APK (landing-dəki "Yüklə" düyməsi → /api/apk).
# Fayl birbaşa layihədədir: public/apk/mtk-app.apk — xarici mənbəyə müraciət yoxdur.
# Yeni versiya: faylı dəyişin (+ istəsəniz version.txt-i) və deploy edin.
# Versiyanı env ilə də vermək olar (version.txt-dən üstündür):
# APK_VERSION=
```

> İstehsalda `APP_URL` saytın **public** ünvanı olmalıdır (`https://mtk.vahid.az/`).
> Canonical, `sitemap.xml`, `robots.txt` və OG URL-ləri bu dəyərdən qurulur
> (bax: `SEO.md`, §5.1).

Dev serveri işə salın:

```bash
npm run dev
```

Sayt `http://localhost:3000` ünvanında açılacaq.

## Video faylları

Sayt videoları [YouTube playlistindən](https://www.youtube.com/playlist?list=PLTn3ZY-dq2xA)
götürür, amma YouTube-un standart pleyeri göstərilmir: video YouTube IFrame API
ilə yüklənir və saytın öz pleyer qatı, düymələri və dizaynı istifadə olunur.

- Tam təqdimat: `fPo59r8XuUc`
- Təlimat videoları: `app/video.ts` faylındakı `GUIDE_VIDEOS`

Bəzi təlimatlar üçün ayrıca YouTube videosu yoxdur; onlar tam təqdimatın uyğun
hissəsindən (`start` saniyəsi ilə) göstərilir. Afişa JPG-ləri
`public/video/` qovluğunda saxlanılır. MP4 faylları repo-ya daxil edilmir
(`.gitignore`-da `/public/video/**/*.mp4`).

YouTube videolarında embed icazəsi aktiv olmalıdır; əks halda pleyer xəta
mesajı göstərəcək.

## Keycloak konfiqurasiyası

`mtk-web` public client-də aşağıdakılar təyin olunmalıdır:

- **Valid redirect URIs**: `http://localhost:3000/auth/callback` (və lazım gələrsə `http://localhost:3000/*`)
- **Valid post logout redirect URIs**: `http://localhost:3000/*`
- Access token-in `aud` sahəsində backend-in gözlədiyi audience-in olması (bax: MTK API-nin `Authentication:Audience` konfiqurasiyası)

Rol əsaslı panel bölmələri istifadəçinin `realm_access.roles` daxilindəki adlara görə göstərilir (bax: `app/lib/auth/roles.ts`).

## Layihə strukturu

```
app/
  components/       Landing səhifə komponentləri (Header, Hero, Footer və s.)
  lib/
    auth/            Keycloak/PKCE giriş axını, AuthContext, rol tərifləri
    api/             Backend API-yə tipli sorğular (buildings.ts, identity.ts)
  panel/             Panel layout-u, naviqasiya, hər modulun səhifələri
  auth/callback/     Keycloak-dan qayıdış nöqtəsi (kod → token mübadiləsi)
```

## Skriptlər

```bash
npm run dev      # dev server
npm run build    # production build
npm run start    # production server
npm run lint     # ESLint
```

## Əlaqəli layihə

Backend API: [AliHasanov97/MTK](https://github.com/AliHasanov97/MTK) — .NET modular monolith, Keycloak-la inteqrasiya olunub, PostgreSQL istifadə edir.
