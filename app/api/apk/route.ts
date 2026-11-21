import { getApkFile } from "@/lib/apkRelease";

export const dynamic = "force-dynamic";

/**
 * APK endirmə nöqtəsi.
 *
 * Fayl layihənin özündədir (`public/apk/mtk-app.apk`) — heç bir xarici mənbəyə
 * (GitHub və s.) müraciət edilmir. Fayl varsa istifadəçi birbaşa statik fayla
 * yönləndirilir: brauzer Range/davam etdirmə və keşdən düzgün istifadə edir.
 *
 * Fayl yoxdursa **HTML** xəta səhifəsi qaytarırıq (əvvəlki `text/plain` xətası
 * `download` linki ilə `apk.txt` kimi saxlanılırdı — artıq belə olmur).
 */
function unavailable(message: string, status = 503) {
  const html = `<!doctype html><html lang="az"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>APK əlçatan deyil</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fafaf8;color:#1d2b24;font:16px/1.5 system-ui,Segoe UI,Roboto,sans-serif;padding:24px}
.card{max-width:460px;background:#fff;border:1px solid #e3e7e2;border-radius:16px;padding:28px;text-align:center;box-shadow:0 10px 30px rgba(20,50,35,.06)}
h1{margin:0 0 10px;font-size:20px}p{margin:0 0 18px;color:#5c6963}
a{display:inline-block;padding:10px 18px;border-radius:10px;background:#2f6b4f;color:#fff;text-decoration:none;font-weight:600}</style>
</head><body><div class="card"><h1>APK hazırda əlçatan deyil</h1><p>${message}</p><a href="/">Ana səhifəyə qayıt</a></div></body></html>`;

  return new Response(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function GET() {
  const apk = getApkFile();

  if (!apk) {
    return unavailable("Tətbiq faylı hələ yerləşdirilməyib. Bir az sonra yenidən cəhd edin.");
  }

  // Nisbi `Location` qaytarırıq. `NextResponse.redirect` mütləq URL tələb edir və
  // `request.url` Docker/proxy arxasında daxili ünvanı (`0.0.0.0:3000`) verir —
  // nəticədə istifadəçi yanlış host-a yönləndirilirdi. Brauzer nisbi yolu cari
  // domenə görə özü həll edir.
  return new Response(null, {
    status: 307,
    headers: { Location: apk.url, "Cache-Control": "no-store" },
  });
}
