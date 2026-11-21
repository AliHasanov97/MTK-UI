"use client";

import { useTranslations } from "next-intl";
import { ColumnFilter } from "../ColumnFilter";
import { FilterChip, MobileFilterBar } from "../MobileFilterBar";
import { DateInput } from "../../components/DateInput";
import { usePanelFormat } from "../shared/format";
import { formatSigned, QUICK_RANGES, type KindFilter } from "./transactionHelpers";

/** Jurnalın üst hissəsi: üç xülasə kartı, tarix/növ/kateqoriya filtrləri. */
export function TransactionFilters({
  startDate,
  endDate,
  search,
  kindFilter,
  categoryFilter,
  categoryOptions,
  totalIncome,
  totalExpense,
  net,
  periodCaption,
  rowCount,
  onStartDate,
  onEndDate,
  onSearch,
  onKindFilter,
  onCategoryFilter,
}: {
  startDate: string;
  endDate: string;
  search: string;
  kindFilter: KindFilter;
  categoryFilter: string[];
  categoryOptions: { value: string; label: string }[];
  totalIncome: number;
  totalExpense: number;
  net: number;
  periodCaption: string;
  rowCount: number;
  onStartDate: (value: string) => void;
  onEndDate: (value: string) => void;
  onSearch: (value: string) => void;
  onKindFilter: (value: KindFilter) => void;
  onCategoryFilter: (value: string[]) => void;
}) {
  const t = useTranslations("panel.transactions");
  const fmt = usePanelFormat();

  return (
    <>
      <div className="ledger-stats">
        <article className="ledger-stat ledger-stat-in">
          <span className="ledger-stat-label">{t("summary.income")}</span>
          <strong className="ledger-value-in">{fmt.money(totalIncome)}</strong>
          <span className="ledger-stat-caption">{periodCaption}</span>
        </article>
        <article className="ledger-stat ledger-stat-out">
          <span className="ledger-stat-label">{t("summary.expense")}</span>
          <strong className="ledger-value-out">{fmt.money(totalExpense)}</strong>
          <span className="ledger-stat-caption">{periodCaption}</span>
        </article>
        <article className="ledger-stat ledger-stat-net">
          <span className="ledger-stat-label">{t("summary.net")}</span>
          <strong className={net < 0 ? "ledger-value-out" : "ledger-value-in"}>{formatSigned(net, fmt.money)}</strong>
          <span className="ledger-stat-caption">{t("summary.count", { count: rowCount })}</span>
        </article>
      </div>

      <section className="panel-card ledger-filters">
        <div className="ledger-filter-fields">
          <div className="form-field">
            <label htmlFor="tx-start">{t("filters.startDate")}</label>
            <DateInput id="tx-start" value={startDate} onChange={(e) => onStartDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="tx-end">{t("filters.endDate")}</label>
            <DateInput id="tx-end" value={endDate} onChange={(e) => onEndDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="tx-search">{t("filters.search")}</label>
            <input
              id="tx-search"
              className="panel-search"
              placeholder={t("filters.searchPlaceholder")}
              value={search}
              onChange={(e) => onSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="ledger-filter-footer">
          <div className="ledger-segmented" role="group" aria-label={t("filters.kindAria")}>
            {(["all", "income", "expense"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={kindFilter === value}
                className={kindFilter === value ? "active" : ""}
                onClick={() => onKindFilter(value)}
              >
                {t(`filters.kind.${value}`)}
              </button>
            ))}
          </div>

          <div className="ledger-quick">
            {QUICK_RANGES.map((preset) => {
              const range = preset.range();
              const isActive = startDate === range.start && endDate === range.end;
              return (
                <button
                  key={preset.key}
                  type="button"
                  className={`ledger-chip${isActive ? " active" : ""}`}
                  onClick={() => {
                    onStartDate(range.start);
                    onEndDate(range.end);
                  }}
                >
                  {t(`quickRange.${preset.labelKey}`)}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <MobileFilterBar activeCount={categoryFilter.length > 0 ? 1 : 0} onClear={() => onCategoryFilter([])}>
        <FilterChip label={t("filters.category")}>
          <ColumnFilter options={categoryOptions} selected={categoryFilter} onChange={onCategoryFilter} />
        </FilterChip>
      </MobileFilterBar>
    </>
  );
}
