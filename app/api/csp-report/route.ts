import { NextResponse } from "next/server";

/**
 * CSP pozuntularının qəbul nöqtəsi. Brauzer `report-uri` ilə buraya POST edir
 * (bax: `proxy.ts`, TEHLUKESIZLIK.md Mərhələ 5).
 *
 * Şəxsi məlumat yazmırıq: yalnız pozulmuş direktiv və URL-lərin ilk 200 simvolu.
 * Cavab həmişə boşdur — brauzerə heç nə qaytarmağa ehtiyac yoxdur.
 */
const MAX_BODY = 20_000;

type CspReport = {
  "violated-directive"?: string;
  effectiveDirective?: string;
  "blocked-uri"?: string;
  blockedURL?: string;
  "document-uri"?: string;
  documentURL?: string;
};

export async function POST(request: Request) {
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return new NextResponse(null, { status: 413 });
    if (!raw) return new NextResponse(null, { status: 204 });

    const body = JSON.parse(raw) as Record<string, unknown>;
    // `report-uri` → { "csp-report": {...} }, `report-to` → [{ body: {...} }]
    const report = (Array.isArray(body) ? body[0]?.body : body["csp-report"]) as CspReport | undefined;

    if (report) {
      console.warn(
        "[csp]",
        JSON.stringify({
          directive: report["violated-directive"] ?? report.effectiveDirective ?? "unknown",
          blocked: (report["blocked-uri"] ?? report.blockedURL ?? "").slice(0, 200),
          document: (report["document-uri"] ?? report.documentURL ?? "").slice(0, 200),
        }),
      );
    }
  } catch {
    /* yanlış format — susqunca uduruq */
  }

  return new NextResponse(null, { status: 204 });
}
