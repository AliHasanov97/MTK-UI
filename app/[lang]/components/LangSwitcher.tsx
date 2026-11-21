"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import "./lang-switcher.css";

/**
 * Dil seçimi: qlobus ikonlu düymə → düymənin altında açılan dropdown.
 *
 * Menyu CSS ilə düyməyə bağlanır (`position: absolute` + `top: 100%`), JS ilə
 * koordinat hesablanmır — ona görə scroll/resize zamanı sürüşmür. Panel
 * topbar-ındakı `overflow: hidden` bu komponent üçün `visible` edilib
 * (bax: panel-civic.css).
 *
 * Seçim cari yolu (sorğu + #hash) saxlayaraq yalnız dil prefiksini dəyişir.
 */
export function LangSwitcher({ className }: { className?: string }) {
  const t = useTranslations("lang");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Ekran oxuyucusu "AZ" əvəzinə dilin tam adını eşitsin.
  const names: Record<string, string> = {
    az: t("azName"),
    ru: t("ruName"),
  };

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
        <span className="lang-select-current">{t(locale)}</span>
        <span className="lang-select-caret" aria-hidden="true">
          ⌄
        </span>
      </button>

      {open && (
        <div ref={menuRef} className="lang-select-menu" role="menu" aria-label={t("label")}>
          {routing.locales.map((code) => {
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
                <span className="lang-select-code">{t(code)}</span>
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
