"use client";

import { useTranslations } from "next-intl";
import {
  vendorChargeStatusFromOrdinal,
  type VendorChargeResponse,
} from "../../../lib/api/vendorCharges";
import { usePanelFormat } from "../../shared/format";
import { TableActions } from "../../shared/ui/TableActions";

/** Müqavilə üzrə yaranmış borcların cədvəli. */
export function ContractCharges({
  charges,
  chargesError,
  canManage,
  canPay,
  busy,
  onPay,
  onCancel,
}: {
  charges: VendorChargeResponse[] | null;
  chargesError: string | null;
  canManage: boolean;
  canPay: boolean;
  busy: boolean;
  onPay: (charge: VendorChargeResponse) => void;
  onCancel: (charge: VendorChargeResponse) => void;
}) {
  const t = useTranslations("panel.contracts");
  const tStatus = useTranslations("panel.sharedDebts");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const statusLabel = (value: string) => (tStatus.has(`status.${value}`) ? tStatus(`status.${value}`) : value);

  return (
    <section className="data-table-wrap purchase-lines">
      <h2>{t("charges.title")}</h2>
      {chargesError && <p className="form-error">{chargesError}</p>}
      {charges === null && !chargesError ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (charges ?? []).length === 0 ? (
        <p className="panel-page-lead">{t("charges.empty")}</p>
      ) : (
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("charges.columns.description")}</th>
                <th>{t("charges.columns.amount")}</th>
                <th>{t("charges.columns.paid")}</th>
                <th>{t("charges.columns.outstanding")}</th>
                <th>{t("charges.columns.dueDate")}</th>
                <th>{t("charges.columns.status")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {(charges ?? []).map((c) => {
                const chargeStatus = vendorChargeStatusFromOrdinal(c.status);
                return (
                  <tr key={c.id}>
                    <td>{c.description}</td>
                    <td>{fmt.money(c.amount)}</td>
                    <td>{fmt.money(c.paidAmount)}</td>
                    <td>
                      <strong>{fmt.money(c.outstandingAmount)}</strong>
                    </td>
                    <td>
                      {c.dueDate ? fmt.date(c.dueDate) : "—"}
                      {c.isOverdue && (
                        <span
                          className="panel-role-tag panel-role-tag-inactive"
                          style={{ marginLeft: 6 }}
                        >
                          {t("charges.overdue")}
                        </span>
                      )}
                    </td>
                    <td>
                      <span
                        className={
                          chargeStatus === "Paid"
                            ? "owner-balance-tag-clear"
                            : chargeStatus === "Cancelled"
                              ? "panel-role-tag panel-role-tag-inactive"
                              : "owner-balance-tag-debt"
                        }
                      >
                        {statusLabel(chargeStatus)}
                      </span>
                    </td>
                    <td>
                      <TableActions>
                        {canPay && (chargeStatus === "Unpaid" || chargeStatus === "PartiallyPaid") && (
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-primary"
                            disabled={busy}
                            onClick={() => onPay(c)}
                          >
                            {t("charges.pay")}
                          </button>
                        )}
                        {canManage && chargeStatus !== "Paid" && chargeStatus !== "Cancelled" && (
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            disabled={busy}
                            onClick={() => onCancel(c)}
                          >
                            {t("charges.cancel")}
                          </button>
                        )}
                      </TableActions>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
