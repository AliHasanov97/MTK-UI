"use client";

import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { ColumnFilter } from "../ColumnFilter";
import { Pagination } from "../shared/ui/Pagination";
import { usePanelFormat } from "../shared/format";
import { formatSigned, type MonthGroup, type Row } from "./transactionHelpers";

/** Aylara görə qruplaşdırılmış jurnal cədvəli və onun səhifələməsi. */
export function TransactionsTable({
  loading,
  rowCount,
  pageGroups,
  categoryFilter,
  categoryOptions,
  creators,
  currentPage,
  pageCount,
  onCategoryFilter,
  onPageChange,
  onOpenRow,
}: {
  loading: boolean;
  rowCount: number;
  pageGroups: (MonthGroup & { pageRows: Row[] })[];
  categoryFilter: string[];
  categoryOptions: { value: string; label: string }[];
  creators: Record<string, string>;
  currentPage: number;
  pageCount: number;
  onCategoryFilter: (value: string[]) => void;
  onPageChange: (page: number) => void;
  onOpenRow: (row: Row) => void;
}) {
  const t = useTranslations("panel.transactions");
  const fmt = usePanelFormat();
  const directionLabel = (value: string) => (t.has(`direction.${value}`) ? t(`direction.${value}`) : value);

  return (
    <div className="data-table-wrap">
      <div className="ledger-table-head">
        <h3>{t("table.title")}</h3>
        {categoryFilter.length > 0 && (
          <button type="button" className="panel-btn panel-btn-sm" onClick={() => onCategoryFilter([])}>
            {t("table.clearCategory", { count: categoryFilter.length })}
          </button>
        )}
        <span className="ledger-count">{t("table.count", { count: rowCount })}</span>
      </div>

      {loading ? (
        <div className="ledger-skeletons" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="ledger-skeleton" />
          ))}
        </div>
      ) : rowCount === 0 ? (
        <div className="ledger-empty">
          <span aria-hidden="true">₼</span>
          <strong>{t("table.emptyTitle")}</strong>
          <p>{t("table.emptyText")}</p>
        </div>
      ) : (
        <div className="owner-table-scroll">
          <table className="data-table ledger-table">
            <colgroup>
              <col className="ledger-col-date" />
              <col className="ledger-col-type" />
              <col className="ledger-col-category" />
              <col className="ledger-col-note" />
              <col className="ledger-col-amount" />
              <col />
            </colgroup>
            <thead>
              <tr>
                <th>{t("table.columns.date")}</th>
                <th>{t("table.columns.kind")}</th>
                <th>
                  <div className="th-row">
                    <span className="th-label">{t("table.columns.category")}</span>
                    <ColumnFilter options={categoryOptions} selected={categoryFilter} onChange={onCategoryFilter} />
                  </div>
                </th>
                <th>{t("table.columns.note")}</th>
                <th className="ledger-th-amount">{t("table.columns.amount")}</th>
                <th>{t("table.columns.creator")}</th>
              </tr>
            </thead>
            <tbody>
              {pageGroups.map((group) => {
                const groupNet = group.income - group.expense;
                return (
                  <Fragment key={group.key}>
                    <tr className="ledger-month-row">
                      <td colSpan={6}>
                        <span className="ledger-month-name">{group.label}</span>
                        <span className="ledger-month-meta">
                          {t("table.monthMeta", {
                            count: group.rows.length,
                            income: fmt.money(group.income),
                            expense: fmt.money(group.expense),
                          })}
                        </span>
                        <span className={`ledger-month-net ${groupNet < 0 ? "ledger-value-out" : "ledger-value-in"}`}>
                          {t("table.monthNet", { amount: formatSigned(groupNet, fmt.money) })}
                        </span>
                      </td>
                    </tr>
                    {group.pageRows.map((row) => (
                      <tr
                        key={row.key}
                        className="data-table-row-clickable"
                        title={t("table.openDocument")}
                        onClick={() => onOpenRow(row)}
                      >
                        <td className="ledger-cell-date">{fmt.dateTime(row.date)}</td>
                        <td>
                          <span className={`ledger-type ledger-type-${row.kind}`}>
                            {directionLabel(row.direction)}
                          </span>
                        </td>
                        <td title={row.category}>{row.category}</td>
                        <td className="ledger-cell-note" title={row.note}>
                          {row.note}
                        </td>
                        <td className={`ledger-cell-amount ${row.amount < 0 ? "ledger-value-out" : "ledger-value-in"}`}>
                          {formatSigned(row.amount, fmt.money)}
                        </td>
                        <td>{creators[row.id] ?? "—"}</td>
                      </tr>
                    ))}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!loading && rowCount > 0 && (
        <Pagination page={currentPage} pageCount={pageCount} onChange={onPageChange} />
      )}
    </div>
  );
}
