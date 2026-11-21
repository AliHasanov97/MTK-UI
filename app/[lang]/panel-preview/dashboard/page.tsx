"use client";

import { Link } from "@/i18n/navigation";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { NAV_MODULES } from "../../panel/nav";
import "../../panel-dark.css";
import "../../panel-civic.css";

const HINT_KEYS: Record<string, string> = {
  "/panel/transactions": "transactions",
  "/panel/appeals": "appeals",
  "/panel/news": "news",
};

const modules = NAV_MODULES.filter(
  (mod) =>
    mod.href !== "/panel" &&
    mod.href !== "/panel/profile" &&
    mod.href !== "/panel/finance/tariffs" &&
    mod.href !== "/panel/contracts",
);

export default function DashboardPreviewPage() {
  const t = useTranslations("panel.overview");
  const tModules = useTranslations("panel.modules");
  const tShell = useTranslations("panel.shell");

  useEffect(() => {
    const theme = new URLSearchParams(window.location.search).get("theme");
    document.documentElement.dataset.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.area = "panel";
  }, []);

  return (
    <div className="panel-shell">
      <aside className="panel-sidebar" aria-hidden="true">
        <div className="panel-sidebar-top">
          <div className="panel-sidebar-brand">
            <span className="brand">MTK</span>
            <small>{tShell("title")}</small>
          </div>
        </div>
        <nav className="panel-nav">
          <span className="panel-nav-item active">
            <span aria-hidden="true">◎</span>
            {tModules("overview")}
          </span>
          {modules.map((mod) => (
            <span className="panel-nav-item" key={mod.href}>
              <span aria-hidden="true">{mod.icon}</span>
              {tModules(mod.labelKey)}
            </span>
          ))}
        </nav>
      </aside>

      <div className="panel-main">
        <main className="panel-content">
          <div className="panel-page">
            <h1>{t("greeting", { name: "Əli Həsənov" })}</h1>
            <p className="panel-page-lead">{t("lead")}</p>
            <div className="panel-card-grid">
              {modules.map((mod, index) => {
                const hintKey = HINT_KEYS[mod.href];
                return (
                  <Link className="panel-card" href={mod.href} key={mod.href}>
                    <span className="panel-card-top">
                      <span className="panel-card-icon" aria-hidden="true">
                        {mod.icon}
                      </span>
                      <span className="panel-card-index" aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </span>
                    <h3>{tModules(mod.labelKey)}</h3>
                    {mod.tabs ? (
                      <span className="panel-card-tabs">
                        <span className="panel-card-tabs-label">{t("sectionsLabel")}</span>
                        <span className="panel-card-chips">
                          {mod.tabs.map((tab) => (
                            <span className="panel-card-chip" key={tab.href}>
                              {tModules(tab.labelKey)}
                            </span>
                          ))}
                        </span>
                      </span>
                    ) : (
                      <p className="panel-card-desc">
                        {hintKey ? t(`hints.${hintKey}`) : t("defaultHint")}
                      </p>
                    )}
                    <span className="panel-card-cta">
                      {t("goToModule")}
                      <span aria-hidden="true">→</span>
                    </span>
                    <span className="panel-card-ghost" aria-hidden="true">
                      {mod.icon}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
