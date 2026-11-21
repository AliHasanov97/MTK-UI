"use client";

import { useTranslations } from "next-intl";
import {
  type PaymentMethodKey,
  type PayrollRunResponse,
} from "../../../lib/api/payments";
import { EntityLink, entityHref } from "../../EntityLinks";
import { usePanelFormat } from "../../shared/format";

const PAYMENT_METHODS: PaymentMethodKey[] = ["BankTransfer", "Cash", "Card"];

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
  const t = useTranslations("panel.finance.payroll");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();

  const methodLabel = (method: string) => (t.has(`method.${method}`) ? t(`method.${method}`) : method);
  const runStatusLabel = (status: number) =>
    t.has(`runStatus.${status}`) ? t(`runStatus.${status}`) : String(status);

  return (
    <section className="data-table-wrap">
      <div className="ledger-table-head">
        <h3>{t("table.employees")}</h3>
        <div className="emek-run-actions">
          <span className="ledger-count">{run.payslips.length}</span>
          <span className={`panel-role-tag ${isApproved ? "panel-role-tag-good" : ""}`}>
            {runStatusLabel(run.status)}
          </span>
          {!isApproved && (
            <button
              type="button"
              className="panel-btn panel-btn-primary"
              onClick={onApprove}
              disabled={approving}
            >
              {approving ? t("table.approving") : t("table.approve")}
            </button>
          )}
          {isApproved && !isPaid && (
            <>
              <select
                className="panel-select"
                aria-label={t("table.paymentMethod")}
                value={paymentMethod}
                onChange={(e) => onPaymentMethodChange(e.target.value as PaymentMethodKey)}
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>{methodLabel(method)}</option>
                ))}
              </select>
              <button
                type="button"
                className="panel-btn panel-btn-primary"
                onClick={onPayAll}
                disabled={payingAll}
              >
                {payingAll ? t("table.payingAll") : t("table.payAll")}
              </button>
            </>
          )}
          {!hasPayments && (
            <button
              type="button"
              className="panel-btn"
              onClick={onRecalculate}
              disabled={recalculating}
              title={t("table.recalculateHint")}
            >
              {recalculating ? t("calculating") : t("table.recalculate")}
            </button>
          )}
          <button
            type="button"
            className="panel-btn"
            onClick={onExportRun}
            disabled={exportingRunId === run.id}
          >
            {exportingRunId === run.id ? t("table.exporting") : t("table.exportAll")}
          </button>
        </div>
      </div>
      <div className="owner-table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t("table.colEmployee")}</th>
              <th className="emek-amount">{t("table.colBase")}</th>
              <th className="emek-amount">{t("table.colBonus")}</th>
              <th className="emek-amount">{t("table.colAdjustment")}</th>
              <th className="emek-amount">{t("table.colGross")}</th>
              <th className="emek-amount">{t("table.colNet")}</th>
              <th>{t("table.colPayment")}</th>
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
                  <td className="emek-amount">{fmt.money(slip.baseSalary)}</td>
                  <td className="emek-amount">{slip.bonusAmount > 0 ? fmt.money(slip.bonusAmount) : tc("emptyValue")}</td>
                  <td className="emek-amount">
                    {slip.adjustmentAmount !== 0 ? fmt.money(slip.adjustmentAmount) : tc("emptyValue")}
                  </td>
                  <td className="emek-amount">{fmt.money(slip.grossSalary)}</td>
                  <td className="emek-amount emek-amount-net">{fmt.money(slip.finalNetSalary)}</td>
                  <td>
                    {isPaidSlip ? (
                      <span className="panel-role-tag panel-role-tag-good">
                        {slip.paymentMethod !== null
                          ? t("table.paidWithMethod", { method: methodLabel(methodKey) })
                          : t("table.paid")}
                      </span>
                    ) : (
                      <span className="panel-role-tag">{t("table.unpaid")}</span>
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
                          {payingSlipId === slip.employeeId ? "..." : t("table.pay")}
                        </button>
                      )}
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm"
                        onClick={() => onExportSlip(slip.employeeId)}
                        disabled={exportingSlipId === slip.employeeId}
                      >
                        {exportingSlipId === slip.employeeId ? "..." : t("table.pdf")}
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
