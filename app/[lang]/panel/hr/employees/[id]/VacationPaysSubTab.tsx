"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  getVacationPaysByEmployee,
  payVacationPay,
  type PaymentMethodKey,
  type VacationPayResponse,
} from "../../../../lib/api/payments";
import { Modal } from "../../../Modal";
import { usePaymentsFormat } from "./paymentsFormat";
import { useErrorMessages } from "../../../shared/errors";

const PAYMENT_METHODS: PaymentMethodKey[] = ["BankTransfer", "Cash", "Card"];

export function VacationPaysSubTab({
  accessToken,
  employeeId,
}: {
  accessToken: string;
  employeeId: string;
}) {
  const t = useTranslations("panel.hr.employees.payments.vacationPays");
  const te = useTranslations("panel.hr.enums");
  const tc = useTranslations("panel.common");
  const fmt = usePaymentsFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [vacationPays, setVacationPays] = useState<VacationPayResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedPay, setSelectedPay] = useState<VacationPayResponse | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    getVacationPaysByEmployee(accessToken, employeeId)
      .then((pays) => {
        setVacationPays([...pays].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, employeeId, reloadKey, errorMessage]);

  const statusText = (status: number) =>
    te.has(`vacationPayStatus.${status}`) ? te(`vacationPayStatus.${status}`) : String(status);

  if (error) return <p className="form-error">{error}</p>;
  if (!vacationPays) return <p className="panel-page-lead">{tc("loading")}</p>;

  if (vacationPays.length === 0) {
    return (
      <div className="hr-empty">
        <strong>{t("emptyTitle")}</strong>
        <span>{t("emptyText")}</span>
      </div>
    );
  }

  return (
    <>
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t("columns.vacationPeriod")}</th>
              <th style={{ textAlign: "center" }}>{t("columns.days")}</th>
              <th style={{ textAlign: "center" }}>{t("columns.avgMonthly")}</th>
              <th style={{ textAlign: "center" }}>{t("columns.avgDaily")}</th>
              <th style={{ textAlign: "right" }}>{t("columns.amount")}</th>
              <th style={{ textAlign: "center" }}>{t("columns.dueDate")}</th>
              <th style={{ textAlign: "center" }}>{t("columns.status")}</th>
              <th style={{ textAlign: "center" }}>{t("columns.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {vacationPays.map((pay) => {
              const isPending = pay.status === 1;
              const isPaid = pay.status === 2;
              const today = new Date();
              const dueDate = new Date(pay.dueDate);
              const isOverdue = isPending && dueDate < today;

              return (
                <tr key={pay.id}>
                  <td>
                    {fmt.date(pay.vacationStartDate)} – {fmt.date(pay.vacationEndDate)}
                  </td>
                  <td style={{ textAlign: "center" }}>{pay.vacationDays}</td>
                  <td style={{ textAlign: "center" }}>{fmt.money(pay.averageMonthlyWage)}</td>
                  <td style={{ textAlign: "center" }}>{fmt.money(pay.averageDailyWage)}</td>
                  <td style={{ textAlign: "right", fontWeight: 600 }}>{fmt.money(pay.totalAmount)}</td>
                  <td style={{ textAlign: "center" }}>
                    <span style={{ color: isOverdue ? "#dc3545" : "#666", fontWeight: isOverdue ? 600 : 400 }}>
                      {fmt.date(pay.dueDate)}
                    </span>
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <span
                      className={`panel-role-tag ${isPaid ? "panel-role-tag-good" : isOverdue ? "panel-role-tag-bad" : ""}`}
                    >
                      {statusText(pay.status)}
                      {isOverdue && ` ${t("overdue")}`}
                    </span>
                  </td>
                  <td style={{ textAlign: "center" }}>
                    {isPending ? (
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm panel-btn-primary"
                        onClick={() => setSelectedPay(pay)}
                      >
                        {t("pay")}
                      </button>
                    ) : (
                      <span style={{ fontSize: 13, color: "#999" }}>
                        {pay.paidAt ? fmt.date(pay.paidAt) : "—"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedPay && (
        <PayVacationPayModal
          accessToken={accessToken}
          vacationPay={selectedPay}
          onClose={() => setSelectedPay(null)}
          onPaid={() => {
            setSelectedPay(null);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </>
  );
}

function PayVacationPayModal({
  accessToken,
  vacationPay,
  onClose,
  onPaid,
}: {
  accessToken: string;
  vacationPay: VacationPayResponse;
  onClose: () => void;
  onPaid: () => void;
}) {
  const t = useTranslations("panel.hr.employees.payments.vacationPays");
  const te = useTranslations("panel.hr.enums");
  const tc = useTranslations("panel.common");
  const fmt = usePaymentsFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("BankTransfer");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePay() {
    setPaying(true);
    setError(null);
    try {
      await payVacationPay(accessToken, vacationPay.id, paymentMethod);
      onPaid();
    } catch (err) {
      setError(errorMessage(err));
      setPaying(false);
    }
  }

  return (
    <Modal title={t("payTitle")} onClose={onClose}>
      <div style={{ marginBottom: "1.5rem" }}>
        <div style={{ marginBottom: "1rem" }}>
          <strong>{vacationPay.employeeFullName}</strong>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", fontSize: 14 }}>
          <div>
            <span style={{ color: "#666" }}>{t("vacationLabel")}</span>{" "}
            <strong>
              {fmt.date(vacationPay.vacationStartDate)} – {fmt.date(vacationPay.vacationEndDate)}
            </strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>{t("daysLabel")}</span> <strong>{vacationPay.vacationDays}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>{t("avgMonthlyLabel")}</span>{" "}
            <strong>{fmt.money(vacationPay.averageMonthlyWage)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>{t("avgDailyLabel")}</span> <strong>{fmt.money(vacationPay.averageDailyWage)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>{t("dueDateLabel")}</span> <strong>{fmt.date(vacationPay.dueDate)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>{t("amountLabel")}</span>{" "}
            <strong style={{ fontSize: 16, color: "#28a745" }}>{fmt.money(vacationPay.totalAmount)}</strong>
          </div>
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="payment-method">{t("paymentMethod")}</label>
        <select
          id="payment-method"
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodKey)}
        >
          {PAYMENT_METHODS.map((method) => (
            <option key={method} value={method}>
              {te.has(`paymentMethods.${method}`) ? te(`paymentMethods.${method}`) : method}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        <button type="button" className="panel-btn" onClick={onClose}>
          {tc("cancel")}
        </button>
        <button type="button" className="panel-btn panel-btn-primary" disabled={paying} onClick={handlePay}>
          {paying ? t("paying") : t("paySubmit")}
        </button>
      </div>
    </Modal>
  );
}
