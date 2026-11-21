"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { usePanelFormat } from "../format";
import { vendorChargeStatusFromOrdinal } from "../../../lib/api/vendorCharges";

/** Borc cədvəlinin sətri üçün minimal struktur — müştəri və tədarükçü DTO-ları uyğundur. */
export type DebtChargeRow = {
  id: string;
  description: string | null;
  period: string | null;
  dueDate: string | null;
  isOverdue: boolean;
  amount: number;
  paidAmount: number;
  outstandingAmount: number;
  status: number;
};

/**
 * Bir qrupun (müştəri/tədarükçü) borc cədvəli. Sətir əməliyyatları üçün
 * əlavə düymələr `renderRowActions` ilə verilir (məs. tədarükçüdə "Bölgü").
 */
export function DebtGroupTable<T extends DebtChargeRow>({
  charges,
  canManage,
  canPay,
  workingId,
  onCancel,
  renderRowActions,
  actionsWrapperClassName,
}: {
  charges: T[];
  canManage: boolean;
  canPay: boolean;
  workingId: string | null;
  onCancel: (charge: T) => void;
  renderRowActions?: (charge: T) => ReactNode;
  /** Verilərsə bütün sətir əməliyyatları bu sinifli div-ə sarılır. */
  actionsWrapperClassName?: string;
}) {
  const t = useTranslations("panel.sharedDebts");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const statusLabel = (value: string) => (t.has(`status.${value}`) ? t(`status.${value}`) : value);

  return (
    <div className="owner-table-scroll">
      <table className="data-table debt-group-table">
        <thead>
          <tr>
            <th>{t("columns.service")}</th>
            <th>{t("columns.period")}</th>
            <th>{t("columns.dueDate")}</th>
            <th className="vendor-th-amount">{t("columns.amount")}</th>
            <th className="vendor-th-amount">{t("columns.paid")}</th>
            <th className="vendor-th-amount">{t("columns.outstanding")}</th>
            <th>{t("columns.status")}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {charges.map((charge) => {
            const status = vendorChargeStatusFromOrdinal(charge.status);
            const open = status === "Unpaid" || status === "PartiallyPaid";
            const extraActions = renderRowActions?.(charge);
            const cancelAction =
              canManage && open ? (
                <button
                  type="button"
                  className="panel-btn panel-btn-sm panel-btn-danger"
                  disabled={workingId === charge.id}
                  onClick={() => onCancel(charge)}
                >
                  {tc("cancel")}
                </button>
              ) : null;

            return (
              <tr key={charge.id}>
                <td data-label={t("columns.service")}>{charge.description ?? t("serviceCharge")}</td>
                <td data-label={t("columns.period")}>{charge.period ?? "—"}</td>
                <td data-label={t("columns.dueDate")}>
                  {charge.dueDate ? fmt.date(charge.dueDate) : "—"}
                  {charge.isOverdue && charge.dueDate && (
                    <div className="debt-advance-note debt-overdue-note">{t("overdue")}</div>
                  )}
                </td>
                <td className="vendor-amount" data-label={t("columns.amount")}>
                  {fmt.money(charge.amount)}
                </td>
                <td className="vendor-amount" data-label={t("columns.paid")}>
                  {fmt.money(charge.paidAmount)}
                </td>
                <td
                  data-label={t("columns.outstanding")}
                  className={`vendor-amount ${
                    charge.outstandingAmount > 0 ? "vendor-value-danger" : "vendor-value-ok"
                  }`}
                >
                  {fmt.money(charge.outstandingAmount)}
                </td>
                <td data-label={t("columns.status")}>
                  <span className={`vendor-status vendor-status-${status.toLowerCase()}`}>
                    {charge.isOverdue && open && canPay
                      ? t("overdueBadge")
                      : statusLabel(status)}
                  </span>
                </td>
                <td>
                  {actionsWrapperClassName ? (
                    <div className={actionsWrapperClassName}>
                      {extraActions}
                      {cancelAction}
                    </div>
                  ) : (
                    <>
                      {extraActions}
                      {cancelAction}
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
