"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  exportPayslipPdf,
  getPayslipsByEmployee,
  payPayslip,
  paymentMethodFromOrdinal,
  type EmployeePayslipResponse,
  type PaymentMethodKey,
} from "../../../../lib/api/payments";
import { saveBlobAsFile } from "../../../../lib/api/client";
import { Modal } from "../../../Modal";
import { usePaymentsFormat } from "./paymentsFormat";
import { useErrorMessages } from "../../../shared/errors";

const PAYMENT_METHODS: PaymentMethodKey[] = ["BankTransfer", "Cash", "Card"];

export function PayslipsSubTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
  const t = useTranslations("panel.hr.employees.payments.payslips");
  const te = useTranslations("panel.hr.enums");
  const tc = useTranslations("panel.common");
  const { money, periodLabel } = usePaymentsFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [payslips, setPayslips] = useState<EmployeePayslipResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlip, setSelectedSlip] = useState<EmployeePayslipResponse | null>(null);
  const [exportingRunId, setExportingRunId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    getPayslipsByEmployee(accessToken, employeeId)
      .then((slips) => {
        setPayslips(slips);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, employeeId, reloadKey, errorMessage]);

  async function handleExport(slip: EmployeePayslipResponse) {
    setExportingRunId(slip.payrollRunId);
    setError(null);
    try {
      const { blob, fileName } = await exportPayslipPdf(accessToken, slip.payrollRunId, employeeId);
      saveBlobAsFile(blob, fileName);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExportingRunId(null);
    }
  }

  const paymentMethodText = (method: number) => {
    const key = paymentMethodFromOrdinal(method);
    return key && te.has(`paymentMethods.${key}`) ? te(`paymentMethods.${key}`) : String(method);
  };

  const payrollStatusText = (status: number) =>
    te.has(`payrollStatus.${status}`) ? te(`payrollStatus.${status}`) : String(status);

  if (error) return <p className="form-error">{error}</p>;
  if (!payslips) return <p className="panel-page-lead">{tc("loading")}</p>;

  if (payslips.length === 0) {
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
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("columns.period")}</th>
                <th style={{ textAlign: "right" }}>{t("columns.baseSalary")}</th>
                <th style={{ textAlign: "right" }}>{t("columns.bonus")}</th>
                <th style={{ textAlign: "right" }}>{t("columns.adjustment")}</th>
                <th style={{ textAlign: "right" }}>{t("columns.gross")}</th>
                <th style={{ textAlign: "right" }}>{t("columns.net")}</th>
                <th style={{ textAlign: "right" }}>{t("columns.employerCost")}</th>
                <th style={{ textAlign: "center" }}>{t("columns.status")}</th>
                <th style={{ textAlign: "center" }}>{t("columns.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {payslips.map((slip) => {
                const key = `${slip.payrollRunId}-${slip.year}-${slip.month}`;
                const isPaidSlip = slip.paidAt !== null;
                const canPay = !isPaidSlip && slip.payrollRunStatus === 3;

                return (
                  <tr key={key}>
                    <td>{periodLabel(slip.year, slip.month)}</td>
                    <td style={{ textAlign: "right" }}>{money(slip.baseSalary)}</td>
                    <td style={{ textAlign: "right" }}>
                      {slip.bonusAmount !== 0 ? money(slip.bonusAmount) : "—"}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {slip.adjustmentAmount !== 0 ? money(slip.adjustmentAmount) : "—"}
                    </td>
                    <td style={{ textAlign: "right" }}>{money(slip.grossSalary)}</td>
                    <td style={{ textAlign: "right", fontWeight: 600 }}>{money(slip.finalNetSalary)}</td>
                    <td style={{ textAlign: "right" }}>{money(slip.totalEmployerCost)}</td>
                    <td style={{ textAlign: "center" }}>
                      {isPaidSlip ? (
                        <span className="panel-role-tag panel-role-tag-good">
                          {t("paid")}
                          {slip.paymentMethod !== null && ` (${paymentMethodText(slip.paymentMethod)})`}
                        </span>
                      ) : (
                        <span className="panel-role-tag">{payrollStatusText(slip.payrollRunStatus)}</span>
                      )}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
                        {canPay && (
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-primary"
                            onClick={() => setSelectedSlip(slip)}
                          >
                            {t("pay")}
                          </button>
                        )}
                        <button
                          type="button"
                          className="panel-btn panel-btn-sm"
                          onClick={() => handleExport(slip)}
                          disabled={exportingRunId === slip.payrollRunId}
                        >
                          {exportingRunId === slip.payrollRunId ? "..." : "PDF"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSlip && (
        <PayPayslipModal
          accessToken={accessToken}
          employeeId={employeeId}
          payslip={selectedSlip}
          onClose={() => setSelectedSlip(null)}
          onPaid={() => {
            setSelectedSlip(null);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </>
  );
}

function PayPayslipModal({
  accessToken,
  employeeId,
  payslip,
  onClose,
  onPaid,
}: {
  accessToken: string;
  employeeId: string;
  payslip: EmployeePayslipResponse;
  onClose: () => void;
  onPaid: () => void;
}) {
  const t = useTranslations("panel.hr.employees.payments.payslips");
  const te = useTranslations("panel.hr.enums");
  const tc = useTranslations("panel.common");
  const { money, periodLabel } = usePaymentsFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("BankTransfer");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePay() {
    setPaying(true);
    setError(null);
    try {
      await payPayslip(accessToken, payslip.payrollRunId, employeeId, paymentMethod);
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
          <strong>{periodLabel(payslip.year, payslip.month)}</strong>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", fontSize: 14 }}>
          <div>
            <span style={{ color: "#666" }}>{t("baseSalaryLabel")}</span> <strong>{money(payslip.baseSalary)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>{t("bonusLabel")}</span>{" "}
            <strong>{money(payslip.bonusAmount)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>{t("adjustmentLabel")}</span>{" "}
            <strong>{money(payslip.adjustmentAmount)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>{t("grossLabel")}</span> <strong>{money(payslip.grossSalary)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>{t("netLabel")}</span>{" "}
            <strong style={{ fontSize: 16, color: "#28a745" }}>{money(payslip.finalNetSalary)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>{t("employerCostLabel")}</span>{" "}
            <strong>{money(payslip.totalEmployerCost)}</strong>
          </div>
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="payslip-payment-method">{t("paymentMethod")}</label>
        <select
          id="payslip-payment-method"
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
