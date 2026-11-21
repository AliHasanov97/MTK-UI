"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { SortDirection } from "../../lib/api/buildings";
import {
  exportMonthlyReportPdf,
  getCompanyBalance,
  searchTransactions,
  transactionDirectionFromOrdinal,
  type CompanyBalanceResponse,
  type TransactionResponse,
} from "../../lib/api/payments";
import { DateInput } from "../../components/DateInput";
import { useErrorMessages } from "../shared/errors";
import { usePanelFormat } from "../shared/format";
import { saveBlobAsFile } from "../../lib/api/client";
import { useAccessToken } from "../shared/hooks/useAccessToken";

// One big pull, aggregated client-side — same "whole ledger" pattern as
// Tranzaksiyalar/Borclar. "Əvvəlki balans" needs the full history before the
// selected month, so the cap is generous; if the ledger ever outgrows it, a
// dedicated backend summary endpoint should replace this client-side reduction.
const FETCH_SIZE = 3000;

// Must match Transaction.ResidentPaymentCategory on the backend — the fixed
// category a resident payment always posts under, which is what "actual
// collection this month" means (as opposed to a manually entered other income).
const RESIDENT_PAYMENT_CATEGORY = "Sakin ödənişi";


const CURRENT_YEAR = new Date().getFullYear();
const CURRENT_MONTH = new Date().getMonth() + 1;

type ExpenseRow = { id: string; category: string; description: string; amount: number };

export function UmumiHesabatView() {
  const t = useTranslations("panel.reports");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const authToken = useAccessToken();
  const [transactions, setTransactions] = useState<TransactionResponse[] | null>(null);
  const [companyBalance, setCompanyBalance] = useState<CompanyBalanceResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [year, setYear] = useState(CURRENT_YEAR);
  const [month, setMonth] = useState(CURRENT_MONTH);

  const load = useCallback(() => {
    if (!authToken) return;
    Promise.all([
      searchTransactions(authToken, {
        sortCriteria: { columnName: "TransactionDate", direction: SortDirection.Ascending },
        pageSize: FETCH_SIZE,
      }),
      getCompanyBalance(authToken),
    ])
      .then(([transactionsRes, balanceRes]) => {
        setTransactions(transactionsRes.transactions);
        setCompanyBalance(balanceRes);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [authToken]);

  useEffect(() => {
    load();
  }, [load]);

  // Exclusive bounds, both in epoch ms — real instants, not strings (the backend's
  // default DateTimeOffset serialization uses "+00:00", never "Z", so a raw string
  // comparison against the two is unreliable; see Tranzaksiyalar for the same fix).
  const monthStartMs = Date.UTC(year, month - 1, 1);
  const monthEndMs = Date.UTC(year, month, 1);

  const summary = useMemo(() => {
    let collected = 0;
    let otherIncome = 0;
    let previousBalance = 0;
    const expenseRows: ExpenseRow[] = [];

    for (const t of transactions ?? []) {
      const ms = new Date(t.transactionDate).getTime();
      const direction = transactionDirectionFromOrdinal(t.direction);
      const signed = direction === "Income" ? t.amount : -t.amount;

      if (ms < monthStartMs) {
        previousBalance += signed;
        continue;
      }
      if (ms >= monthEndMs) continue;

      if (direction === "Income") {
        if (t.category === RESIDENT_PAYMENT_CATEGORY) collected += t.amount;
        else otherIncome += t.amount;
      } else {
        expenseRows.push({ id: t.id, category: t.category, description: t.description ?? "—", amount: t.amount });
      }
    }

    expenseRows.sort((a, b) => a.category.localeCompare(b.category, "az") || a.description.localeCompare(b.description, "az"));
    const totalExpense = expenseRows.reduce((sum, r) => sum + r.amount, 0);
    const monthlyIncome = collected + otherIncome;
    const monthlyBalance = previousBalance + monthlyIncome;
    const finalBalance = monthlyBalance - totalExpense;

    return { collected, otherIncome, previousBalance, expenseRows, totalExpense, monthlyIncome, monthlyBalance, finalBalance };
  }, [transactions, monthStartMs, monthEndMs]);

  if (!authToken) return null;

  const loading = !transactions;

  // Rowspan groups for the category column, like a classic printed statement —
  // consecutive expense rows of the same category share one merged cell. The №
  // column merges the same way and counts groups, not lines — two rows under
  // the same category are one numbered entry, not two.
  const categoryRowSpans = new Map<number, number>();
  const categoryGroupNumbers = new Map<number, number>();
  let groupCounter = 0;
  summary.expenseRows.forEach((row, i) => {
    if (i > 0 && summary.expenseRows[i - 1].category === row.category) return;
    groupCounter += 1;
    categoryGroupNumbers.set(i, groupCounter);
    let span = 1;
    while (summary.expenseRows[i + span]?.category === row.category) span++;
    categoryRowSpans.set(i, span);
  });

  const today = new Date();
  const generatedOn = fmt.date(today.toISOString());
  const monthLong = t(`months.long.${month}`);

  function shiftMonth(delta: number) {
    const shifted = new Date(year, month - 1 + delta, 1);
    setYear(shifted.getFullYear());
    setMonth(shifted.getMonth() + 1);
  }

  const periodValue = `${year}-${String(month).padStart(2, "0")}`;
  async function handleExportPdf() {
    if (!authToken) return;
    setExporting(true);
    setError(null);
    try {
      const { blob, fileName } = await exportMonthlyReportPdf(authToken, year, month);
      saveBlobAsFile(blob, fileName);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <div className="umumi-hesabat-toolbar">
        <div className="umumi-period-nav">
          <button
            type="button"
            className="umumi-period-arrow"
            onClick={() => shiftMonth(-1)}
            aria-label={t("summary.prevMonth")}
          >
            ‹
          </button>
          <DateInput mode="month"
            className="umumi-period-input"
            value={periodValue}
            onChange={(e) => {
              const [y, m] = e.target.value.split("-").map(Number);
              if (y && m) {
                setYear(y);
                setMonth(m);
              }
            }}
          />
          <button
            type="button"
            className="umumi-period-arrow"
            onClick={() => shiftMonth(1)}
            aria-label={t("summary.nextMonth")}
          >
            ›
          </button>
        </div>
        <div className="umumi-toolbar-right">
          {companyBalance && (
            <span className="umumi-balance-pill">
              {t("summary.officialBalance")}{" "}
              <strong className={companyBalance.currentBalance < 0 ? "vendor-value-danger" : "vendor-value-ok"}>
                {fmt.money(companyBalance.currentBalance)}
              </strong>
            </span>
          )}
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => window.print()}>
            ⎙ {t("summary.print")}
          </button>
          <button type="button" className="panel-btn panel-btn-primary" onClick={handleExportPdf} disabled={loading || exporting}>
            {exporting ? t("summary.pdfPreparing") : t("summary.downloadPdf")}
          </button>
        </div>
      </div>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="ledger-skeletons" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="ledger-skeleton" />
          ))}
        </div>
      ) : (
        <div className="umumi-grid">
          <h2 className="umumi-grid-title">
            {t("summary.reportTitle", { month: monthLong, year })}
          </h2>

          <div className="owner-table-scroll">
            <table className="umumi-grid-table umumi-income-table">
              <thead>
                <tr>
                  <th colSpan={5} className="umumi-grid-band">
                    {t("summary.incomeBand")}
                  </th>
                </tr>
                <tr className="umumi-grid-colheads">
                  <th className="umumi-grid-col-num">№</th>
                  <th className="vendor-th-amount">{t("summary.columns.collected")}</th>
                  <th className="vendor-th-amount">{t("summary.columns.otherIncome")}</th>
                  <th className="vendor-th-amount">{t("summary.columns.previousBalance")}</th>
                  <th className="vendor-th-amount">{t("summary.columns.monthlyIncome")}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="umumi-grid-col-num" data-label="№">1</td>
                  <td className="vendor-amount" data-label={t("summary.columns.collected")}>{fmt.money(summary.collected)}</td>
                  <td className="vendor-amount" data-label={t("summary.columns.otherIncome")}>{fmt.money(summary.otherIncome)}</td>
                  <td data-label={t("summary.columns.previousBalance")} className={`vendor-amount ${summary.previousBalance < 0 ? "vendor-value-danger" : ""}`}>
                    {fmt.money(summary.previousBalance)}
                  </td>
                  <td className="vendor-amount umumi-grid-emphasis" data-label={t("summary.columns.monthlyIncome")}>{fmt.money(summary.monthlyIncome)}</td>
                </tr>
              </tbody>
            </table>

            <table className="umumi-grid-table">
              <thead>
                <tr>
                  <th colSpan={4} className="umumi-grid-band">
                    {t("summary.expenseBand")}
                  </th>
                </tr>
                <tr className="umumi-grid-colheads">
                  <th className="umumi-grid-col-num">№</th>
                  <th>{t("summary.columns.category")}</th>
                  <th>{t("summary.columns.description")}</th>
                  <th className="vendor-th-amount">{t("summary.columns.amount")}</th>
                </tr>
              </thead>
              <tbody>
                {summary.expenseRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="umumi-empty">
                      {t("summary.emptyExpenses")}
                    </td>
                  </tr>
                ) : (
                  summary.expenseRows.map((row, i) => (
                    <tr key={row.id}>
                      {categoryRowSpans.has(i) && (
                        <>
                          <td rowSpan={categoryRowSpans.get(i)} className="umumi-grid-col-num">
                            {categoryGroupNumbers.get(i)}
                          </td>
                          <td rowSpan={categoryRowSpans.get(i)} className="umumi-grid-category">
                            {row.category}
                          </td>
                        </>
                      )}
                      <td>{row.description}</td>
                      <td className="vendor-amount">{fmt.money(row.amount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {summary.expenseRows.length > 0 && (
                <tfoot>
                  <tr>
                    <td colSpan={3}>{t("summary.totalExpense")}</td>
                    <td className="vendor-amount">{fmt.money(summary.totalExpense)}</td>
                  </tr>
                </tfoot>
              )}
            </table>

            <table className="umumi-grid-table umumi-income-table">
              <thead>
                <tr>
                  <th colSpan={6} className="umumi-grid-band">
                    {t("summary.summaryBand")}
                  </th>
                </tr>
                <tr className="umumi-grid-colheads">
                  <th className="vendor-th-amount">{t("summary.columns.previousBalance")}</th>
                  <th className="vendor-th-amount">{t("summary.columns.currentMonthlyIncome")}</th>
                  <th className="vendor-th-amount">{t("summary.columns.otherIncome")}</th>
                  <th className="vendor-th-amount">{t("summary.columns.monthlyBalance")}</th>
                  <th className="vendor-th-amount">{t("summary.columns.totalMonthlyExpense")}</th>
                  <th className="vendor-th-amount">{t("summary.columns.finalBalance")}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td data-label={t("summary.columns.previousBalance")} className={`vendor-amount ${summary.previousBalance < 0 ? "vendor-value-danger" : ""}`}>
                    {fmt.money(summary.previousBalance)}
                  </td>
                  <td data-label={t("summary.columns.currentMonthlyIncome")} className="vendor-amount">{fmt.money(summary.collected)}</td>
                  <td data-label={t("summary.columns.otherIncome")} className="vendor-amount">{fmt.money(summary.otherIncome)}</td>
                  <td data-label={t("summary.columns.monthlyBalance")} className={`vendor-amount ${summary.monthlyBalance < 0 ? "vendor-value-danger" : ""}`}>
                    {fmt.money(summary.monthlyBalance)}
                  </td>
                  <td data-label={t("summary.columns.totalMonthlyExpense")} className="vendor-amount">{fmt.money(summary.totalExpense)}</td>
                  <td data-label={t("summary.columns.finalBalance")} className={`vendor-amount umumi-grid-emphasis ${summary.finalBalance < 0 ? "vendor-value-danger" : ""}`}>
                    {fmt.money(summary.finalBalance)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="umumi-grid-footer">
            <span>{t("summary.preparedOn", { date: generatedOn })}</span>
            {companyBalance && (
              <span>
                {t("summary.officialBalanceAll")}{" "}
                <strong className={companyBalance.currentBalance < 0 ? "vendor-value-danger" : "vendor-value-ok"}>
                  {fmt.money(companyBalance.currentBalance)}
                </strong>
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
