import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

// Panel, demo və auth səhifələri heç vaxt indekslənməməlidir. `robots.txt`-dəki
// Disallow botu saxlayır, bu başlıq isə artıq indekslənmiş URL-i indeksdən
// çıxarır — ikisi birlikdə lazımdır (bax: SEO.md, §5.3).
const NOINDEX_HEADER = { key: "X-Robots-Tag", value: "noindex, nofollow" };

// Statik təhlükəsizlik başlıqları (bax: TEHLUKESIZLIK.md, Mərhələ 1).
// CSP burada deyil, `proxy.ts`-dədir — nonce hər sorğu üçün təzə olmalıdır.
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Sayt iframe içində göstərilmir; CSP-dəki frame-ancestors 'none' ilə eyni məntiq.
  { key: "X-Frame-Options", value: "DENY" },
  {
    // `interest-cohort` köhnəlib (FLoC ləğv edilib) — siyahıya salınmır.
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  // Yalnız HTTPS üzərində məna kəsb edir. includeSubDomains üçün bütün
  // *.vahid.az hostlarının HTTPS olduğunu yoxla; `preload` hələ əlavə olunmur.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  // Keycloak axını tam redirect-dir (popup yoxdur) → same-origin təhlükəsizdir.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

// Bütün səhifələr `/[lang]/...` altındadır (bax: i18n/routing.ts) — panel və
// auth üçün noindex qaydaları da dil prefiksini nəzərə almalıdır.
const NOINDEX_SOURCES = [
  "/:lang(az|ru|kk|en)/panel/:path*",
  "/:lang(az|ru|kk|en)/panel-preview/:path*",
  "/:lang(az|ru|kk|en)/auth/:path*",
];

/**
 * İctimai səhifələrin URL seqmentləri ingilis dilinə keçdi (hər iki dildə eyni).
 * Köhnə azərbaycanca ünvanlar 308 ilə yeniyə yönləndirilir — bookmark və
 * paylaşılmış linklər sınmır. Qaydalar sıra ilə yoxlanılır: konkret təlimat
 * slug-ları ümumi `/telimat/:path*` qaydasından ƏVVƏL gəlməlidir.
 */
const LEGACY_REDIRECTS: { source: string; destination: string }[] = [
  // Təlimat slug-ları: /telimat/binalar → /guides/buildings
  { source: "/:lang(az|ru|kk|en)/telimat/binalar", destination: "/:lang/guides/buildings" },
  { source: "/:lang(az|ru|kk|en)/telimat/inventar", destination: "/:lang/guides/inventory" },
  { source: "/:lang(az|ru|kk|en)/telimat/muqavileler", destination: "/:lang/guides/contracts" },
  { source: "/:lang(az|ru|kk|en)/telimat/borclar", destination: "/:lang/guides/debts" },
  { source: "/:lang(az|ru|kk|en)/telimat/maliyye", destination: "/:lang/guides/finance" },
  { source: "/:lang(az|ru|kk|en)/telimat/tranzaksiyalar", destination: "/:lang/guides/transactions" },
  { source: "/:lang(az|ru|kk|en)/telimat/hesabatlar", destination: "/:lang/guides/reports" },
  { source: "/:lang(az|ru|kk|en)/telimat/muraciyetler", destination: "/:lang/guides/appeals" },
  { source: "/:lang(az|ru|kk|en)/telimat/istifadeciler", destination: "/:lang/guides/users" },
  { source: "/:lang(az|ru|kk|en)/telimat/idareetme", destination: "/:lang/guides/administration" },
  { source: "/:lang(az|ru|kk|en)/telimat/profil", destination: "/:lang/guides/profile" },
  // Ümumi seqmentlər
  { source: "/:lang(az|ru|kk|en)/sistem", destination: "/:lang/system" },
  { source: "/:lang(az|ru|kk|en)/telimat", destination: "/:lang/guides" },
  { source: "/:lang(az|ru|kk|en)/telimat/:path*", destination: "/:lang/guides/:path*" },
  { source: "/:lang(az|ru|kk|en)/haqqimizda", destination: "/:lang/about" },
  { source: "/:lang(az|ru|kk|en)/xeberler", destination: "/:lang/news" },
  { source: "/:lang(az|ru|kk|en)/xeberler/:path*", destination: "/:lang/news/:path*" },
  { source: "/:lang(az|ru|kk|en)/elaqe", destination: "/:lang/contact" },
  { source: "/:lang(az|ru|kk|en)/taqdimat", destination: "/:lang/presentation" },
  { source: "/:lang(az|ru|kk|en)/mexfilik", destination: "/:lang/privacy" },
];

/**
 * Panel daxili ünvanlar da ingilis dilinə keçdi (`/panel/binalar` → `/panel/buildings`).
 * Köhnə ünvanlar 308 ilə yeniyə yönləndirilir — panel əlfəcinləri və paylaşılmış
 * linklər sınmır. Qaydalar ən konkretdən ən ümumiyə doğru sıralanır.
 */
const LEGACY_PANEL_REDIRECTS: { source: string; destination: string }[] = [
  // Binalar
  { source: "/:lang(az|ru|kk|en)/panel/binalar/bina-siyahisi", destination: "/:lang/panel/buildings/list" },
  { source: "/:lang(az|ru|kk|en)/panel/binalar/bina/:path*", destination: "/:lang/panel/buildings/building/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/binalar/menzil/:path*", destination: "/:lang/panel/buildings/apartment/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/binalar/qarajlar", destination: "/:lang/panel/buildings/garages" },
  { source: "/:lang(az|ru|kk|en)/panel/binalar/qaraj/:path*", destination: "/:lang/panel/buildings/garage/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/binalar/sahibler/:path*", destination: "/:lang/panel/buildings/owners/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/binalar", destination: "/:lang/panel/buildings" },
  // İnventar
  { source: "/:lang(az|ru|kk|en)/panel/inventar/anbar", destination: "/:lang/panel/inventory/warehouse" },
  { source: "/:lang(az|ru|kk|en)/panel/inventar/materiallar/:path*", destination: "/:lang/panel/inventory/materials/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/inventar/daxilolmalar/:path*", destination: "/:lang/panel/inventory/receipts/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/inventar/cixarislar/:path*", destination: "/:lang/panel/inventory/issues/:path*" },
  // Maliyyə
  { source: "/:lang(az|ru|kk|en)/panel/maliyye-emeliyyatlari/elave-gelirler", destination: "/:lang/panel/finance/extra-income" },
  { source: "/:lang(az|ru|kk|en)/panel/maliyye-emeliyyatlari/emek-haqqi", destination: "/:lang/panel/finance/payroll" },
  { source: "/:lang(az|ru|kk|en)/panel/maliyye-emeliyyatlari/odenisler", destination: "/:lang/panel/finance/payments" },
  { source: "/:lang(az|ru|kk|en)/panel/maliyye-emeliyyatlari/salinmalar/:path*", destination: "/:lang/panel/finance/charges/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/maliyye-emeliyyatlari/tariflar", destination: "/:lang/panel/finance/tariffs" },
  { source: "/:lang(az|ru|kk|en)/panel/maliyye-emeliyyatlari/vacation-pays", destination: "/:lang/panel/finance/vacation-pays" },
  { source: "/:lang(az|ru|kk|en)/panel/maliyye-emeliyyatlari/xercler", destination: "/:lang/panel/finance/expenses" },
  { source: "/:lang(az|ru|kk|en)/panel/maliyye-emeliyyatlari", destination: "/:lang/panel/finance" },
  { source: "/:lang(az|ru|kk|en)/panel/borclar/tedarukculer", destination: "/:lang/panel/debts/vendors" },
  { source: "/:lang(az|ru|kk|en)/panel/borclar", destination: "/:lang/panel/debts" },
  { source: "/:lang(az|ru|kk|en)/panel/muqavileler/:path*", destination: "/:lang/panel/contracts/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/tedarukculer/:path*", destination: "/:lang/panel/vendors/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/musteriler/:path*", destination: "/:lang/panel/customers/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/tranzaksiyalar", destination: "/:lang/panel/transactions" },
  // Hesabatlar
  { source: "/:lang(az|ru|kk|en)/panel/hesabatlar/umumi", destination: "/:lang/panel/reports/overview" },
  { source: "/:lang(az|ru|kk|en)/panel/hesabatlar", destination: "/:lang/panel/reports" },
  // Müraciətlər (köhnə səhv yazılmış `muraciyetler` də bura düşür)
  { source: "/:lang(az|ru|kk|en)/panel/muracietler/:path*", destination: "/:lang/panel/appeals/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/muraciyetler/:path*", destination: "/:lang/panel/appeals/:path*" },
  // HR
  { source: "/:lang(az|ru|kk|en)/panel/hr/isciler/:path*", destination: "/:lang/panel/hr/employees/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/hr/erizeler", destination: "/:lang/panel/hr/requests" },
  { source: "/:lang(az|ru|kk|en)/panel/hr/emrler", destination: "/:lang/panel/hr/orders" },
  { source: "/:lang(az|ru|kk|en)/panel/hr/davamiyyet", destination: "/:lang/panel/hr/timesheet" },
  { source: "/:lang(az|ru|kk|en)/panel/hr/teqvim", destination: "/:lang/panel/hr/calendar" },
  { source: "/:lang(az|ru|kk|en)/panel/hr/lugetler", destination: "/:lang/panel/hr/dictionaries" },
  // İdentifikasiya və s.
  { source: "/:lang(az|ru|kk|en)/panel/istifadeciler", destination: "/:lang/panel/users" },
  { source: "/:lang(az|ru|kk|en)/panel/rollar", destination: "/:lang/panel/roles" },
  { source: "/:lang(az|ru|kk|en)/panel/qruplar", destination: "/:lang/panel/groups" },
  { source: "/:lang(az|ru|kk|en)/panel/xeberler", destination: "/:lang/panel/news" },
  { source: "/:lang(az|ru|kk|en)/panel/profil", destination: "/:lang/panel/profile" },
  { source: "/:lang(az|ru|kk|en)/panel/idareetme/:path*", destination: "/:lang/panel/administration/:path*" },
  { source: "/:lang(az|ru|kk|en)/panel/idareetme", destination: "/:lang/panel/administration" },
];

const nextConfig: NextConfig = {
  // Required for the Docker build: produces a self-contained .next/standalone
  // server (only the node_modules it actually needs) instead of requiring the
  // full node_modules tree in the runtime image.
  output: "standalone",
  // Framework versiyasını cavab başlıqlarında elan etmirik.
  poweredByHeader: false,
  experimental: {
    // Kök layout `app/[lang]/layout.tsx` kimi dinamik seqmentdə olduğu üçün
    // uyğun gəlməyən URL-lər üçün ayrıca tam HTML sənədi lazımdır
    // (bax: app/global-not-found.tsx).
    globalNotFound: true,
  },
  async redirects() {
    return [...LEGACY_PANEL_REDIRECTS, ...LEGACY_REDIRECTS].map((rule) => ({ ...rule, permanent: true }));
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      ...NOINDEX_SOURCES.map((source) => ({ source, headers: [NOINDEX_HEADER] })),
    ];
  },
};

export default withNextIntl(nextConfig);
