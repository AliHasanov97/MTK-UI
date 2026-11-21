"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import "./lang-switcher.css";

/**
 * Dil seçimi: qlobus düyməsi → düymənin altında bayraqlı dropdown.
 *
 * Menyu CSS ilə düyməyə bağlanır (`position: absolute` + `top: 100%`), JS ilə
 * koordinat hesablanmır — ona görə scroll/resize zamanı sürüşmür. Panel
 * topbar-ındakı `overflow: hidden` bu komponent üçün `visible` edilib
 * (bax: panel-civic.css).
 *
 * Seçim cari yolu (sorğu + #hash) saxlayaraq yalnız dil prefiksini dəyişir.
 *
 * Bayraqlar emoji deyil, inline SVG-dir: Windows brauzerlərində bayraq emoji
 * göstərilmir (onun yerinə "AZ"/"RU" hərfləri çıxır).
 */
function Flag({ code }: { code: string }) {
  if (code === "ru") {
    return (
      <svg className="lang-select-flag" viewBox="0 0 30 20" aria-hidden="true">
        <rect width="30" height="6.67" fill="#fff" />
        <rect y="6.67" width="30" height="6.67" fill="#0039a6" />
        <rect y="13.33" width="30" height="6.67" fill="#d52b1e" />
      </svg>
    );
  }

  if (code === "en") {
    return (
      <svg className="lang-select-flag" viewBox="0 0 30 20" aria-hidden="true">
        <rect width="30" height="20" fill="#012169" />
        <path d="M0 0l30 20M30 0L0 20" stroke="#fff" strokeWidth="4" />
        <path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" strokeWidth="2" />
        <path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6" />
        <path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="3.4" />
      </svg>
    );
  }

  if (code === "kk") {
    return (
      <svg className="lang-select-flag" viewBox="0 0 30 20" aria-hidden="true">
        <rect width="30" height="20" fill="#00afca" />
        <g fill="#fec50c">
          <circle cx="15" cy="9.2" r="2.1" />
          <path d="M15 5.1l.32 1.05 1.1-.12-.72.84.62.91-1.06-.32-.84.72.12-1.1L13.46 7l1.1-.32z" />
          <path d="M15 12.2c-1.1 0-2 .35-2.7.9.8-.1 1.5 0 2 .2-1 .1-1.8.4-2.4.9.9-.1 1.6 0 2.2.3.3-.25.6-.37.9-.37s.6.12.9.37c.6-.3 1.3-.4 2.2-.3-.6-.5-1.4-.8-2.4-.9.5-.2 1.2-.3 2-.2-.7-.55-1.6-.9-2.7-.9z" />
        </g>
        <g stroke="#fec50c" strokeWidth=".55" strokeLinecap="round">
          <path d="M15 4.6V3.1M11.9 5.9l-1-1M18.1 5.9l1-1M10.6 9.2H9.1M19.4 9.2h1.5M11.9 12.5l-1 1M18.1 12.5l1 1" />
        </g>
      </svg>
    );
  }

  // Azərbaycan (default).
  return (
    <svg className="lang-select-flag" viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="6.67" fill="#00b5e2" />
      <rect y="6.67" width="30" height="6.67" fill="#ef3340" />
      <rect y="13.33" width="30" height="6.67" fill="#509e2f" />
      <circle cx="11.6" cy="10" r="2.5" fill="#fff" />
      <circle cx="12.55" cy="10" r="2.05" fill="#ef3340" />
      <path
        d="M15.9 8.5l.38 1.17 1.23-.02-.98.74.39 1.17-.99-.74-.98.74.39-1.17-.98-.74 1.23.02z"
        fill="#fff"
      />
    </svg>
  );
}

export function LangSwitcher({ className }: { className?: string }) {
  const t = useTranslations("lang");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Dil adları heç vaxt tərcümə olunmur — hər dil öz adı ilə göstərilir
  // (məs. KK seçildikdə də “Azərbaycanca” / “Русский” kimi qalır).
  const names: Record<string, string> = {
    az: "Azərbaycanca",
    ru: "Русский",
    kk: "Қазақша",
    en: "English",
  };

  // Menyu sırası UI qərarıdır — `routing.locales` sırasından asılı deyil.
  // Siyahıda olmayan yeni dil varsa, avtomatik olaraq sona əlavə olunur.
  const menuOrder = ["az", "en", "ru", "kk"];
  const menuLocales = [...routing.locales].sort(
    (a, b) => (menuOrder.indexOf(a) + 1 || 99) - (menuOrder.indexOf(b) + 1 || 99),
  );

  const closeMenu = () => setOpen(false);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      closeMenu();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
        rootRef.current?.querySelector<HTMLButtonElement>(".lang-select-trigger")?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    // Açılanda seçilmiş dilə fokus ver (klaviatura ilə işləmək üçün).
    const frame = requestAnimationFrame(() => {
      menuRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    });

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const change = (next: string) => {
    closeMenu();
    if (next === locale) return;
    const suffix =
      typeof window === "undefined" ? "" : `${window.location.search}${window.location.hash}`;
    router.replace(`${pathname}${suffix}`, { locale: next });
  };

  return (
    <div className={className ? `lang-select ${className}` : "lang-select"} ref={rootRef}>
      <button
        type="button"
        className="lang-select-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t("label")}: ${names[locale]}`}
        onClick={() => setOpen((value) => !value)}
      >
        <svg
          className="lang-select-globe"
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9M12 3c-2.5 2.6-3.8 5.6-3.8 9s1.3 6.4 3.8 9" />
        </svg>
      </button>

      {open && (
        <div ref={menuRef} className="lang-select-menu" role="menu" aria-label={t("label")}>
          {menuLocales.map((code) => {
            const active = code === locale;
            return (
              <button
                key={code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className="lang-select-item"
                onClick={() => change(code)}
              >
                <Flag code={code} />
                <span className="lang-select-name">{names[code]}</span>
                <span className="lang-select-check" aria-hidden="true">
                  {active ? "✓" : ""}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
