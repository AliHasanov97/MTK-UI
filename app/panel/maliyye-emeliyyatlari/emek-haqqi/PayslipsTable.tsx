"use client";

import {
  PAYMENT_METHOD_LABELS,
  payrollRunStatusLabel,
  type PaymentMethodKey,
  type PayrollRunResponse,
} from "../../../lib/api/payments";
import { EntityLink, entityHref } from "../../EntityLinks";
import { money } from "./payrollHelpers";

/** Run əməliyyatları + işçi üzrə əmək haqqı cədvəli. */
export function PayslipsTable({
  run,
  isApproved,
  isPaid,
  hasPayments,
  paymentMethod,
  onPaymentMethodChange,
  approving,
  onApprove,
  payingAll,
  onPayAll,
  recalculating,
  onRecalculate,
  exportingRunId,
  onExportRun,
  payingSlipId,
  onPaySlip,
  exportingSlipId,
  onExportSlip,
}: {
  run: PayrollRunResponse;
  isApproved: boolean | null;
  isPaid: boolean | null;
  hasPayments: boolean;
  paymentMethod: PaymentMethodKey;
  onPaymentMethodChange: (method: PaymentMethodKey) => void;
  approving: boolean;
  onApprove: () => void;
  payingAll: boolean;
  onPayAll: () => void;
  recalculating: boolean;
  onRecalculate: () => void;
  exportingRunId: string | null;
  onExportRun: () => void;
  payingSlipId: string | null;
  onPaySlip: (employeeId: string) => void;
  exportingSlipId: string | null;
  onExportSlip: (employeeId: string) => void;
}) {
  return (
    <section className="data-table-wrap">
      <div className="ledger-table-head">
        <h3>İşçilər</h3>
        <div className="emek-run-actions">
          <span className="ledger-count">{run.payslips.length}</span>
          <span className={`panel-role-tag ${isApproved ? "panel-role-tag-good" : ""}`}>
            {payrollRunStatusLabel(run.status)}
          </span>
          {!isApproved && (
            <button
              type="button"
              className="panel-btn panel-btn-primary"
              onClick={onApprove}
              disabled={approving}
            >
              {approving ? "Təsdiq edilir..." : "Təsdiqlə"}
            </button>
          )}
          {isApproved && !isPaid && (
            <>
              <select
                className="panel-select"
                aria-label="Ödəniş üsulu"
                value={paymentMethod}
                onChange={(e) => onPaymentMethodChange(e.target.value as PaymentMethodKey)}
              >
                <option value="BankTransfer">Bank köçürməsi</option>
                <option value="Cash">Nağd</option>
                <option value="Card">Kart</option>
              </select>
              <button
                type="button"
                className="panel-btn panel-btn-primary"
                onClick={onPayAll}
                disabled={payingAll}
              >
                {payingAll ? "Ödənilir..." : "Hamısını ödə"}
              </button>
            </>
          )}
          {!hasPayments && (
            <button
              type="button"
              className="panel-btn"
              onClick={onRecalculate}
              disabled={recalculating}
              title="Sonradan əlavə olunan bonus/düzəlişləri də daxil etmək üçün hesablamanı yenidən qurur"
            >
              {recalculating ? "Hesablanır..." : "Yenidən hesabla"}
            </button>
          )}
          <button
            type="button"
            className="panel-btn"
            onClick={onExportRun}
            disabled={exportingRunId === run.id}
          >
            {exportingRunId === run.id ? "Export edilir..." : "PDF (Hamısı)"}
          </button>
        </div>
      </div>
      <div className="owner-table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>İşçi</th>
              <th className="emek-amount">Əsas maaş</th>
              <th className="emek-amount">Bonus</th>
              <th className="emek-amount">Düzəliş</th>
              <th className="emek-amount">Gross</th>
              <th className="emek-amount">Net</th>
              <th>Ödəniş</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {run.payslips.map((slip) => {
              const isPaidSlip = slip.paidAt !== null;
              const methodKey =
                slip.paymentMethod === 0 ? "Cash" : slip.paymentMethod === 1 ? "BankTransfer" : "Card";
              return (
                <tr key={slip.employeeId}>
                  <td><EntityLink href={entityHref.employee(slip.employeeId)}>{slip.employeeFullName}</EntityLink></td>
                  <td className="emek-amount">{money(slip.baseSalary)}</td>
                  <td className="emek-amount">{slip.bonusAmount > 0 ? money(slip.bonusAmount) : "—"}</td>
                  <td className="emek-amount">
                    {slip.adjustmentAmount !== 0 ? money(slip.adjustmentAmount) : "—"}
                  </td>
                  <td className="emek-amount">{money(slip.grossSalary)}</td>
                  <td className="emek-amount emek-amount-net">{money(slip.finalNetSalary)}</td>
                  <td>
                    {isPaidSlip ? (
                      <span className="panel-role-tag panel-role-tag-good">
                        Ödənilib {slip.paymentMethod !== null && `(${PAYMENT_METHOD_LABELS[methodKey]})`}
                      </span>
                    ) : (
                      <span className="panel-role-tag">Ödənilməyib</span>
                    )}
                  </td>
                  <td>
                    <div className="emek-row-actions">
                      {isApproved && !isPaidSlip && (
                        <button
                          type="button"
                          className="panel-btn panel-btn-sm panel-btn-primary"
                          onClick={() => onPaySlip(slip.employeeId)}
                          disabled={payingSlipId === slip.employeeId}
                        >
                          {payingSlipId === slip.employeeId ? "..." : "Ödə"}
                        </button>
                      )}
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm"
                        onClick={() => onExportSlip(slip.employeeId)}
                        disabled={exportingSlipId === slip.employeeId}
                      >
                        {exportingSlipId === slip.employeeId ? "..." : "PDF"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
