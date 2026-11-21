"use client";

import { useEffect, useState } from "react";

type Lang = "az" | "ru" | "kk" | "en";

const COPY: Record<Lang, { title: string; text: string; retry: string; home: string; digest: string }> = {
  az: {
    title: "Sistemdə kritik xəta baş verdi",
    text: "Səhifə yüklənə bilmədi. Yenidən cəhd edin; davam edərsə, bir qədər sonra qayıdın və ya idarəyə xəbər verin.",
    retry: "Yenidən cəhd et",
    home: "Ana səhifə",
    digest: "Xəta kodu",
  },
  ru: {
    title: "В системе произошла критическая ошибка",
    text: "Страница не загрузилась. Попробуйте снова; если ошибка повторяется, вернитесь позже или сообщите администратору.",
    retry: "Повторить",
    home: "Главная",
    digest: "Код ошибки",
  },
  kk: {
    title: "Жүйеде маңызды қате орын алды",
    text: "Бет жүктелмеді. Қайталап көріңіз; қате қайталанса, кейінірек оралыңыз немесе әкімшілікке хабарласыңыз.",
    retry: "Қайталау",
    home: "Басты бет",
    digest: "Қате коды",
  },
  en: {
    title: "A critical system error occurred",
    text: "The page could not be loaded. Try again; if the problem continues, come back later or contact the administration.",
    retry: "Try again",
    home: "Home",
    digest: "Error code",
  },
};

/**
 * Kök layout-un özündə baş verən xəta (500). Bu fayl layout-u əvəz edir: öz <html>/<body>-si və
 * stilləri olmalıdır, qlobal CSS və mövzu (tund rejim) bura çatmır — rəng sistem mövzusuna görə seçilir.
 *
 * Dil provider-i də mövcud deyil (layout işləmədi) — dil birbaşa URL-dən, mount-dan sonra götürülür.
 */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const [lang, setLang] = useState<Lang>("az");

  useEffect(() => {
    console.error(error);
    // Dil yalnız mount-dan sonra oxuna bilər: layout/provider işləmədiyi üçün
    // `useLocale()` yoxdur, URL isə SSR-də əlçatan deyil.
    const segment = window.location.pathname.split("/")[1];
    const next: Lang = segment === "ru" ? "ru" : segment === "kk" ? "kk" : segment === "en" ? "en" : "az";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLang(next);
  }, [error]);

  const t = COPY[lang];

  return (
    <html lang={lang}>
      <head>
        <title>{t.title}</title>
        <style>{`
          :root{color-scheme:light dark;--bg:#f7f8f4;--ink:#162522;--muted:#6b7771;--green:#345c4a;--card:#fff;--line:#d6ddd0}
          @media (prefers-color-scheme:dark){:root{--bg:#0e1713;--ink:#e8efe9;--muted:#9fb0a6;--green:#2f6b4d;--card:#1d2d27;--line:#3a5045}}
          *{box-sizing:border-box}
          body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:var(--bg);color:var(--ink);font-family:Arial,Helvetica,sans-serif;text-align:center}
          .code{font-size:clamp(96px,22vw,160px);line-height:1;font-weight:800;letter-spacing:-6px;color:var(--green)}
          h1{margin:6px 0 10px;font-size:26px;letter-spacing:-.8px}
          p{margin:0 auto;max-width:420px;line-height:1.75;color:var(--muted)}
          .actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:26px}
          button,a{font:inherit;font-weight:700;font-size:14px;padding:12px 20px;border-radius:9px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer;text-decoration:none}
          .primary{background:var(--green);border-color:var(--green);color:#fff}
          small{display:block;margin-top:20px;color:var(--muted);font-size:12px}
        `}</style>
      </head>
      <body>
        <main>
          <div className="code">500</div>
          <h1>{t.title}</h1>
          <p>{t.text}</p>
          <div className="actions">
            <button type="button" className="primary" onClick={() => retry()}>
              {t.retry}
            </button>
            {/* Tam yükləmə: layout xətası halında client naviqasiyası etibarlı deyil */}
            <a href={`/${lang}`}>{t.home}</a>
          </div>
          {error.digest && (
            <small>
              {t.digest}: {error.digest}
            </small>
          )}
        </main>
      </body>
    </html>
  );
}
