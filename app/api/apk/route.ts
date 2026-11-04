import { NextResponse, type NextRequest } from "next/server";
import { getUpstreamApkUrl } from "../../lib/apkRelease";

export const dynamic = "force-dynamic";

/**
 * Sadə IP əsaslı limit: hər IP dəqiqədə 20 APK endirməsi. Bu, GitHub-a gedən
 * stream-lərin sui-istifadəsini məhdudlaşdırır (bax: TEHLUKESIZLIK.md, P2.6).
 * Yaddaş prosesdədir — çox instanslı deploy-da hər instans öz sayğacını saxlayır,
 * real limit üçün reverse proxy/WAF daha düzgündür.
 */
const RATE_LIMIT = 20;
const WINDOW_MS = 60_000;
const hits = new Map<string, { count: number; resetAt: number }>();

function clientIp(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

function isRateLimited(key: string) {
  const now = Date.now();
  const entry = hits.get(key);

  if (!entry || entry.resetAt <= now) {
    // Yaddaşın böyüməsinin qarşısı: köhnə pəncərələri təmizləyirik.
    if (hits.size > 5_000) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    }
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

/**
 * APK yükləmə nöqtəsi: fayl serverdən keçərək verilir, ona görə brauzerdə
 * və endirmə tarixçəsində yalnız saytın öz ünvanı görünür.
 */
export async function GET(request: NextRequest) {
  if (isRateLimited(clientIp(request))) {
    return new NextResponse("Çox sayda sorğu. Bir az sonra yenidən cəhd edin.", {
      status: 429,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "60" },
    });
  }

  try {
    const upstream = await fetch(getUpstreamApkUrl(), {
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
    });

    if (!upstream.ok || !upstream.body) {
      return new Response("APK hazırda əlçatan deyil. Bir az sonra yenidən cəhd edin.", {
        status: 502,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    const headers = new Headers({
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Disposition": 'attachment; filename="mtk-app.apk"',
      "Cache-Control": "no-store",
    });

    const length = upstream.headers.get("content-length");
    if (length) headers.set("Content-Length", length);

    return new Response(upstream.body, { headers });
  } catch {
    return new Response("APK hazırda əlçatan deyil. Bir az sonra yenidən cəhd edin.", {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
