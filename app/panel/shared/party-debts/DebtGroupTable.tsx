"use client";

import type { ReactNode } from "react";
import { formatMoney } from "../format";
import {
  VENDOR_CHARGE_STATUS_LABELS,
  vendorChargeStatusFromOrdinal,
} from "../../../lib/api/vendorCharges";

// Səhifələrdə tarix ISO sətrinin ilk 10 simvolu kimi göstərilir (Intl deyil) —
// davranışı dəyişməmək üçün eyni üsul saxlanılır.
const dateOnly = (iso: string) => iso.slice(0, 10);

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
  return (
    <div className="owner-table-scroll">
      <table className="data-table debt-group-table">
        <thead>
          <tr>
            <th>Xidmət</th>
            <th>Dövr</th>
            <th>Son tarix</th>
            <th className="vendor-th-amount">Məbləğ</th>
            <th className="vendor-th-amount">Ödənilib</th>
            <th className="vendor-th-amount">Qalıq</th>
            <th>Status</th>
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
                  Ləğv et
                </button>
              ) : null;

            return (
              <tr key={charge.id}>
                <td data-label="Xidmət">{charge.description ?? "Xidmət borcu"}</td>
                <td data-label="Dövr">{charge.period ?? "—"}</td>
                <td data-label="Son tarix">
                  {charge.dueDate ? dateOnly(charge.dueDate) : "—"}
                  {charge.isOverdue && charge.dueDate && (
                    <div className="debt-advance-note debt-overdue-note">gecikib</div>
                  )}
                </td>
                <td className="vendor-amount" data-label="Məbləğ">
                  {formatMoney(charge.amount)}
                </td>
                <td className="vendor-amount" data-label="Ödənilib">
                  {formatMoney(charge.paidAmount)}
                </td>
                <td
                  data-label="Qalıq"
                  className={`vendor-amount ${
                    charge.outstandingAmount > 0 ? "vendor-value-danger" : "vendor-value-ok"
                  }`}
                >
                  {formatMoney(charge.outstandingAmount)}
                </td>
                <td data-label="Status">
                  <span className={`vendor-status vendor-status-${status.toLowerCase()}`}>
                    {charge.isOverdue && open && canPay
                      ? "Gecikib"
                      : VENDOR_CHARGE_STATUS_LABELS[status]}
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
