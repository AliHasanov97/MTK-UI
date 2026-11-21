"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import {
  searchVacationPays,
  payVacationPay,
  paymentMethodFromOrdinal,
  type VacationPayResponse,
  type PaymentMethodKey,
  type SearchVacationPaysResult,
} from "../../../lib/api/payments";
import { QueryComparisonType } from "../../../lib/api/buildings";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import { EntityLink, entityHref } from "../../EntityLinks";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";
import { Pagination } from "../../shared/ui/Pagination";

const PAGE_SIZE = 20;
const PAYMENT_METHODS: PaymentMethodKey[] = ["BankTransfer", "Cash", "Card"];
const STATUS_FILTERS = [1, 2] as const;

function isOverdue(dueDate: string, status: number): boolean {
  if (status !== 1) return false; // Only Pending can be overdue
  const due = new Date(dueDate);
  const now = new Date();
  return due < now;
}

function PayVacationPayModal({
  vacationPay,
  onClose,
  onPaid,
}: {
  vacationPay: VacationPayResponse;
  onClose: () => void;
  onPaid: () => void;
}) {
  const t = useTranslations("panel.finance.vacationPays");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("BankTransfer");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methodLabel = (method: string) => (t.has(`method.${method}`) ? t(`method.${method}`) : method);

  async function handlePay() {
    if (auth.status !== "authenticated") return;
    setPaying(true);
    setError(null);
    try {
      await payVacationPay(auth.accessToken, vacationPay.id, paymentMethod);
      onPaid();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPaying(false);
    }
  }

  return (
    <Modal title={t("payModal.title")} onClose={onClose}>
      <div style={{ padding: "0 24px 24px" }}>
        {error && <p className="form-error">{error}</p>}

        <div style={{ marginBottom: 16 }}>
          <p>
            <strong>{t("payModal.employee")}</strong>{" "}
            <EntityLink href={entityHref.employee(vacationPay.employeeId)}>{vacationPay.employeeFullName}</EntityLink>
          </p>
          <p>
            <strong>{t("payModal.period")}</strong> {t("periodRange", { start: fmt.date(vacationPay.vacationStartDate), end: fmt.date(vacationPay.vacationEndDate) })}
          </p>
          <p>
            <strong>{t("payModal.days")}</strong> {vacationPay.vacationDays}
          </p>
          <p>
            <strong>{t("payModal.amount")}</strong> {fmt.money(vacationPay.totalAmount)}
          </p>
          <p>
            <strong>{t("payModal.dueDate")}</strong> {fmt.date(vacationPay.dueDate)}
          </p>
        </div>

        <div className="form-field">
          <label htmlFor="payment-method">{t("payModal.paymentMethod")}</label>
          <select
            id="payment-method"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodKey)}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {methodLabel(method)}
              </option>
            ))}
          </select>
        </div>

        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose} disabled={paying}>
            {tc("cancel")}
          </button>
          <button type="button" className="panel-btn panel-btn-primary" onClick={handlePay} disabled={paying}>
            {paying ? t("payModal.paying") : t("payModal.pay")}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function VacationPaysView() {
  const t = useTranslations("panel.finance.vacationPays");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const [result, setResult] = useState<SearchVacationPaysResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState(1);

  // Filters
  const [filterStatus, setFilterStatus] = useState<number[]>([]);
  const [filterEmployee, setFilterEmployee] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  const [payingVacationPay, setPayingVacationPay] = useState<VacationPayResponse | null>(null);

  const statusLabel = (status: number) =>
    t.has(`status.${status}`) ? t(`status.${status}`) : String(status);
  const methodLabel = (method: number) => {
    const key = paymentMethodFromOrdinal(method);
    return key && t.has(`method.${key}`) ? t(`method.${key}`) : String(method);
  };

  // Reset to page 1 when filters change
  const filterSignature = JSON.stringify([filterStatus, filterEmployee, filterDateFrom, filterDateTo]);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  useEffect(() => {
    if (auth.status !== "authenticated") return;

    const filters = [];
    if (filterStatus.length > 0) {
      filters.push({ columnName: "Status", comparison: QueryComparisonType.In, value: filterStatus });
    }
    if (filterEmployee.trim()) {
      filters.push({
        columnName: "EmployeeFullName",
        comparison: QueryComparisonType.Contains,
        value: filterEmployee.trim(),
      });
    }
    if (filterDateFrom) {
      filters.push({
        columnName: "DueDate",
        comparison: QueryComparisonType.GreaterThanOrEqual,
        value: filterDateFrom,
      });
    }
    if (filterDateTo) {
      filters.push({
        columnName: "DueDate",
        comparison: QueryComparisonType.LessThanOrEqual,
        value: filterDateTo,
      });
    }

    searchVacationPays(auth.accessToken, {
      filters: filters.length > 0 ? filters : null,
      sortCriteria: { columnName: "DueDate", direction: 0 }, // Ascending (earliest first)
      page: pageNumber - 1,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setResult(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, filterStatus, filterEmployee, filterDateFrom, filterDateTo, pageNumber, errorMessage]);

  if (auth.status !== "authenticated") return null;

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / result.pageSize)) : 1;
  const activeFilterCount = [filterStatus, filterEmployee, filterDateFrom, filterDateTo].filter(
    (f) => (Array.isArray(f) ? f.length > 0 : !!f)
  ).length;

  function handlePaid() {
    setPayingVacationPay(null);
    // Refresh the list
    setPageNumber(pageNumber); // Trigger re-fetch
  }

  return (
    <div>
      {/* TOOLBAR */}
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("filters.employeePlaceholder")}
          value={filterEmployee}
          onChange={(e) => setFilterEmployee(e.target.value)}
        />
        <select
          value={filterStatus.length === 1 ? filterStatus[0] : ""}
          onChange={(e) => {
            const val = e.target.value;
            setFilterStatus(val ? [Number(val)] : []);
          }}
        >
          <option value="">{t("filters.allStatuses")}</option>
          {STATUS_FILTERS.map((status) => (
            <option key={status} value={status}>{statusLabel(status)}</option>
          ))}
        </select>
        <DateInput value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} />
        <DateInput value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} />
        {activeFilterCount > 0 && (
          <button
            type="button"
            className="panel-btn panel-btn-sm"
            onClick={() => {
              setFilterStatus([]);
              setFilterEmployee("");
              setFilterDateFrom("");
              setFilterDateTo("");
            }}
          >
            {t("filters.clear", { count: activeFilterCount })}
          </button>
        )}
      </div>

      {/* ERROR STATE */}
      {error && (
        <div className="panel-denied" style={{ marginBottom: 16 }}>
          <h2>{t("errorTitle")}</h2>
          <p>{error}</p>
        </div>
      )}

      {/* LOADING STATE */}
      {!result ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <>
          {/* TABLE */}
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("table.employee")}</th>
                  <th>{t("table.period")}</th>
                  <th>{t("table.days")}</th>
                  <th>{t("table.avgMonthly")}</th>
                  <th>{t("table.avgDaily")}</th>
                  <th>{t("table.amount")}</th>
                  <th>{t("table.dueDate")}</th>
                  <th>{tc("status")}</th>
                  <th>{tc("actions")}</th>
                </tr>
              </thead>
              <tbody>
                {result.vacationPays.length === 0 && (
                  <tr>
                    <td colSpan={9}>{tc("noResults")}</td>
                  </tr>
                )}
                {result.vacationPays.map((vp) => {
                  const overdue = isOverdue(vp.dueDate, vp.status);
                  return (
                    <tr key={vp.id} style={overdue ? { backgroundColor: "#ffebee" } : undefined}>
                      <td><EntityLink href={entityHref.employee(vp.employeeId)}>{vp.employeeFullName}</EntityLink></td>
                      <td>{t("periodRange", { start: fmt.date(vp.vacationStartDate), end: fmt.date(vp.vacationEndDate) })}</td>
                      <td>{vp.vacationDays}</td>
                      <td>{fmt.money(vp.averageMonthlyWage)}</td>
                      <td>{fmt.money(vp.averageDailyWage)}</td>
                      <td>
                        <strong>{fmt.money(vp.totalAmount)}</strong>
                      </td>
                      <td>
                        {fmt.date(vp.dueDate)}
                        {overdue && (
                          <span style={{ color: "#c62828", marginLeft: 8, fontSize: "0.9em" }}>
                            {t("table.overdue")}
                          </span>
                        )}
                      </td>
                      <td>
                        {statusLabel(vp.status)}
                        {vp.status === 2 && vp.paymentMethod !== null && (
                          <>
                            <br />
                            <small>{methodLabel(vp.paymentMethod)}</small>
                          </>
                        )}
                      </td>
                      <td>
                        {vp.status === 1 && (
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-primary"
                            onClick={() => setPayingVacationPay(vp)}
                          >
                            {t("table.pay")}
                          </button>
                        )}
                        {vp.status === 2 && <span style={{ color: "#666" }}>{t("table.paid")}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <Pagination page={pageNumber} pageCount={totalPages} onChange={setPageNumber} label={t("totalCount", { count: result.totalCount, page: result.page + 1, pages: totalPages })} />
        </>
      )}

      {/* PAY MODAL */}
      {payingVacationPay && (
        <PayVacationPayModal
          vacationPay={payingVacationPay}
          onClose={() => setPayingVacationPay(null)}
          onPaid={handlePaid}
        />
      )}
    </div>
  );
}
