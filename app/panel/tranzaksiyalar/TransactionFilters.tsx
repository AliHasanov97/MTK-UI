"use client";

import { ColumnFilter } from "../ColumnFilter";
import { FilterChip, MobileFilterBar } from "../MobileFilterBar";
import { DateInput } from "../../components/DateInput";
import { formatMoney, formatSigned, QUICK_RANGES, type KindFilter } from "./transactionHelpers";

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
  return (
    <>
      <div className="ledger-stats">
        <article className="ledger-stat ledger-stat-in">
          <span className="ledger-stat-label">Daxilolma</span>
          <strong className="ledger-value-in">{formatMoney(totalIncome)}</strong>
          <span className="ledger-stat-caption">{periodCaption}</span>
        </article>
        <article className="ledger-stat ledger-stat-out">
          <span className="ledger-stat-label">Xərc</span>
          <strong className="ledger-value-out">{formatMoney(totalExpense)}</strong>
          <span className="ledger-stat-caption">{periodCaption}</span>
        </article>
        <article className="ledger-stat ledger-stat-net">
          <span className="ledger-stat-label">Xalis</span>
          <strong className={net < 0 ? "ledger-value-out" : "ledger-value-in"}>{formatSigned(net)}</strong>
          <span className="ledger-stat-caption">{rowCount} əməliyyat</span>
        </article>
      </div>

      <section className="panel-card ledger-filters">
        <div className="ledger-filter-fields">
          <div className="form-field">
            <label htmlFor="tx-start">Başlanğıc</label>
            <DateInput id="tx-start" value={startDate} onChange={(e) => onStartDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="tx-end">Son</label>
            <DateInput id="tx-end" value={endDate} onChange={(e) => onEndDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="tx-search">Axtarış</label>
            <input
              id="tx-search"
              className="panel-search"
              placeholder="Kateqoriya və ya qeyd üzrə…"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="ledger-filter-footer">
          <div className="ledger-segmented" role="group" aria-label="Tranzaksiya növü">
            {(["all", "income", "expense"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={kindFilter === value}
                className={kindFilter === value ? "active" : ""}
                onClick={() => onKindFilter(value)}
              >
                {value === "all" ? "Hamısı" : value === "income" ? "Gəlir" : "Xərc"}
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
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>      </section>

      <MobileFilterBar activeCount={categoryFilter.length > 0 ? 1 : 0} onClear={() => onCategoryFilter([])}>
        <FilterChip label="Kateqoriya">
          <ColumnFilter options={categoryOptions} selected={categoryFilter} onChange={onCategoryFilter} />
        </FilterChip>
      </MobileFilterBar>
    </>
  );
}
