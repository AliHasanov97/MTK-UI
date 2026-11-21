import createIntlMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

/**
 * İki iş bir yerdə:
 *  1) Dil routingi (next-intl) — prefikssiz yolun /az və ya /ru-ya yönləndirilməsi.
 *  2) CSP — nonce hər sorğu üçün təzə olmalıdır (bax: TEHLUKESIZLIK.md, Mərhələ 2).
 *
 * `CSP_ENFORCE=1` olana qədər başlıq `Content-Security-Policy-Report-Only` kimi
 * göndərilir: heç nə bloklanmır, yalnız pozuntular hesabat verilir.
 */

const handleI18nRouting = createIntlMiddleware(routing);

function originOf(value: string | undefined) {
  if (!value) return "";
  try {
    return new URL(value).origin;
  } catch {
    return "";
  }
}

function buildCsp(nonce: string, isDev: boolean) {
  // API və Keycloak brauzerdən birbaşa çağırılır → connect-src-də olmalıdır.
  const api = originOf(process.env.NEXT_PUBLIC_API_URL);
  const auth = originOf(process.env.KEYCLOAK_URL);

  const connectSrc = ["'self'", api, auth, ...(isDev ? ["ws:", "wss:"] : [])]
    .filter(Boolean)
    .join(" ");

  // `https:` — BBCode xəbər şəkilləri istənilən hostdan gələ bilər (backend onları
  // yükləyir). API hostu ayrıca verilir, çünki dev-də http ola bilər.
  const imgSrc = ["'self'", "data:", "blob:", "https:", api].filter(Boolean).join(" ");

  return [
    "default-src 'self'",
    // Next öz skriptlərinə nonce verir. YouTube iframe_api skripti etibarlı bundle
    // tərəfindən yaradıldığı üçün `strict-dynamic` onu buraxır.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // 42 faylda `style={{}}` və global-error-da inline <style> var — məcburi güzəşt.
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc}`,
    "font-src 'self'",
    `connect-src ${connectSrc}`,
    "frame-src 'self' blob: https://www.youtube.com https://www.youtube-nocookie.com",
    "media-src 'self' blob: https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
    "report-uri /api/csp-report",
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV !== "production";
  const csp = buildCsp(nonce, isDev);

  // next-intl gələn request başlıqlarını klonlayıb server komponentlərinə ötürür —
  // ona görə nonce-u məhz burada yazırıq (layout `headers()` ilə oxuyur).
  request.headers.set("x-nonce", nonce);
  request.headers.set("Content-Security-Policy", csp);
  // Qlobal 404 səhifəsi (`app/global-not-found.tsx`) layout-suz işlədiyi üçün
  // dili yalnız buradan öyrənə bilir.
  request.headers.set("x-pathname", request.nextUrl.pathname);

  const response = handleI18nRouting(request);

  const headerName =
    process.env.CSP_ENFORCE === "1"
      ? "Content-Security-Policy"
      : "Content-Security-Policy-Report-Only";
  // Yönləndirmə (məs. / → /az) cavabında da CSP başlığı olur — zərəri yoxdur,
  // əksinə, brauzer ilk cavabdan təhlükəsizlik siyasətini görür.
  response.headers.set(headerName, csp);

  return response;
}

export const config = {
  matcher: [
    {
      // API, statik fayllar (nöqtəli yollar: sitemap.xml, robots.txt, ikonlar) və
      // prefetch-lər dil routinginə ehtiyac duymur.
      source: "/((?!api|_next|_vercel|.*\\..*).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
