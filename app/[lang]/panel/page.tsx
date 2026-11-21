"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "../lib/auth/AuthContext";
import { NAV_MODULES } from "./nav";

/** Bölməsi olmayan modullar üçün kartın altında göstərilən qısa izah (`panel.overview.hints.*`). */
const MODULE_HINT_KEYS: Record<string, string> = {
  "/panel/finance/tariffs": "tariffs",
  "/panel/transactions": "transactions",
  "/panel/appeals": "appeals",
  "/panel/news": "news",
  "/panel/profile": "profile",
};

export default function PanelOverviewPage() {
  const auth = useAuth();
  const t = useTranslations("panel.overview");
  const tModules = useTranslations("panel.modules");
  if (auth.status !== "authenticated") return null;

  const modules = NAV_MODULES.filter(
    (mod) =>
      mod.href !== "/panel" &&
      (!mod.roles || mod.roles.some((role) => auth.user.roles.includes(role))),
  );

  return (
    <div className="panel-page">
      <h1>{t("greeting", { name: auth.user.name ?? auth.user.username })}</h1>
      <p className="panel-page-lead">{t("lead")}</p>
      <div className="panel-card-grid">
        {modules.map((mod, index) => {
          const hintKey = MODULE_HINT_KEYS[mod.href];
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
                <p className="panel-card-desc">{hintKey ? t(`hints.${hintKey}`) : t("defaultHint")}</p>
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
  );
}
