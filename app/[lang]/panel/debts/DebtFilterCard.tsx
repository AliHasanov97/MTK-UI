"use client";

import { useTranslations } from "next-intl";

export type DebtScope = "open" | "paid" | "all";

const SCOPES = ["open", "paid", "all"] as const;

/** Borclar səhifəsinin axtarış + vəziyyət filtri kartı (yalnız props). */
export function DebtFilterCard({
  totalCount,
  search,
  onSearchChange,
  scope,
  onScopeChange,
}: {
  totalCount: number;
  search: string;
  onSearchChange: (value: string) => void;
  scope: DebtScope;
  onScopeChange: (value: DebtScope) => void;
}) {
  const t = useTranslations("panel.debts");

  return (
    <section className="debt-filter-card" aria-label={t("filter.aria")}>
      <div className="debt-filter-title">
        <div>
          <h2>{t("filter.title")}</h2>
          <p>{t("filter.count", { count: totalCount })}</p>
        </div>
        <input
          className="panel-search debt-search"
          placeholder={t("filter.searchPlaceholder")}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
      <div className="debt-filter-options">
        <div className="ledger-segmented" role="group" aria-label={t("filter.statusAria")}>
          {SCOPES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={scope === option}
              className={scope === option ? "active" : ""}
              onClick={() => onScopeChange(option)}
            >
              {t(`filter.${option}`)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
