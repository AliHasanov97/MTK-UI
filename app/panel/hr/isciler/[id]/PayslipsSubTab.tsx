"use client";

import { useEffect, useState } from "react";
import {
  exportPayslipPdf,
  getPayslipsByEmployee,
  payPayslip,
  PAYMENT_METHOD_LABELS,
  paymentMethodLabel,
  payrollRunStatusLabel,
  type EmployeePayslipResponse,
  type PaymentMethodKey,
} from "../../../../lib/api/payments";
import { saveBlobAsFile } from "../../../../lib/api/client";
import { hrErrorMessage } from "../../shared";
import { Modal } from "../../../Modal";
import { money, periodLabel } from "./paymentsFormat";

export function PayslipsSubTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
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
      .catch((err) => setError(hrErrorMessage(err)));
  }, [accessToken, employeeId, reloadKey]);

  async function handleExport(slip: EmployeePayslipResponse) {
    setExportingRunId(slip.payrollRunId);
    setError(null);
    try {
      const { blob, fileName } = await exportPayslipPdf(accessToken, slip.payrollRunId, employeeId);
      saveBlobAsFile(blob, fileName);
    } catch (err) {
      setError(hrErrorMessage(err));
    } finally {
      setExportingRunId(null);
    }
  }

  if (error) return <p className="form-error">{error}</p>;
  if (!payslips) return <p className="panel-page-lead">Yüklənir…</p>;

  if (payslips.length === 0) {
    return (
      <div className="hr-empty">
        <strong>Payslip yoxdur</strong>
        <span>Bu işçi üçün hələ əmək haqqı hesablanmayıb.</span>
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
                <th>Dövr</th>
                <th style={{ textAlign: "right" }}>Baza maaş</th>
                <th style={{ textAlign: "right" }}>Bonus</th>
                <th style={{ textAlign: "right" }}>Düzəliş</th>
                <th style={{ textAlign: "right" }}>Gross</th>
                <th style={{ textAlign: "right" }}>Xalis</th>
                <th style={{ textAlign: "right" }}>İşəgötürən xərci</th>
                <th style={{ textAlign: "center" }}>Status</th>
                <th style={{ textAlign: "center" }}>Əməliyyatlar</th>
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
                          Ödənilib
                          {slip.paymentMethod !== null && ` (${paymentMethodLabel(slip.paymentMethod)})`}
                        </span>
                      ) : (
                        <span className="panel-role-tag">{payrollRunStatusLabel(slip.payrollRunStatus)}</span>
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
                            Ödə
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
      setError(hrErrorMessage(err));
      setPaying(false);
    }
  }

  return (
    <Modal title="Əmək Haqqını Ödə" onClose={onClose}>
      <div style={{ marginBottom: "1.5rem" }}>
        <div style={{ marginBottom: "1rem" }}>
          <strong>{periodLabel(payslip.year, payslip.month)}</strong>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", fontSize: 14 }}>
          <div>
            <span style={{ color: "#666" }}>Baza maaş:</span> <strong>{money(payslip.baseSalary)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>Bonus:</span>{" "}
            <strong>{money(payslip.bonusAmount)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>Düzəliş:</span>{" "}
            <strong>{money(payslip.adjustmentAmount)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>Gross:</span> <strong>{money(payslip.grossSalary)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>Xalis:</span>{" "}
            <strong style={{ fontSize: 16, color: "#28a745" }}>{money(payslip.finalNetSalary)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>İşəgötürən xərci:</span>{" "}
            <strong>{money(payslip.totalEmployerCost)}</strong>
          </div>
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="payslip-payment-method">Ödəniş üsulu</label>
        <select
          id="payslip-payment-method"
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodKey)}
        >
          <option value="BankTransfer">{PAYMENT_METHOD_LABELS.BankTransfer}</option>
          <option value="Cash">{PAYMENT_METHOD_LABELS.Cash}</option>
          <option value="Card">{PAYMENT_METHOD_LABELS.Card}</option>
        </select>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        <button type="button" className="panel-btn" onClick={onClose}>
          Ləğv et
        </button>
        <button type="button" className="panel-btn panel-btn-primary" disabled={paying} onClick={handlePay}>
          {paying ? "Ödənilir…" : "Ödəniş et"}
        </button>
      </div>
    </Modal>
  );
}
