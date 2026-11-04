import type { NextConfig } from "next";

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

const nextConfig: NextConfig = {
  // Required for the Docker build: produces a self-contained .next/standalone
  // server (only the node_modules it actually needs) instead of requiring the
  // full node_modules tree in the runtime image.
  output: "standalone",
  // Framework versiyasını cavab başlıqlarında elan etmirik.
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      { source: "/panel/:path*", headers: [NOINDEX_HEADER] },
      { source: "/panel-preview/:path*", headers: [NOINDEX_HEADER] },
      { source: "/auth/:path*", headers: [NOINDEX_HEADER] },
    ];
  },
};

export default nextConfig;
