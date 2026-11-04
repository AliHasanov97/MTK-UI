"use client";

import {
  VENDOR_CHARGE_STATUS_LABELS,
  vendorChargeStatusFromOrdinal,
  type VendorChargeResponse,
} from "../../../lib/api/vendorCharges";
import { TableActions } from "../../shared/ui/TableActions";

const dateOnly = (iso: string) => iso.slice(0, 10);
const money = (n: number) => `${n.toFixed(2)} ₼`;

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
  return (
    <section className="data-table-wrap purchase-lines">
      <h2>Tədarükçü borcları</h2>
      {chargesError && <p className="form-error">{chargesError}</p>}
      {charges === null && !chargesError ? (
        <p className="panel-page-lead">Yüklənir…</p>
      ) : (charges ?? []).length === 0 ? (
        <p className="panel-page-lead">
          Bu müqavilə üzrə hələ borc yaranmayıb. Cədvəl üzrə xidmət borcları avtomatik yaradılır.
        </p>
      ) : (
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Təsvir</th>
                <th>Məbləğ</th>
                <th>Ödənilib</th>
                <th>Qalıq</th>
                <th>Son tarix</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {(charges ?? []).map((c) => {
                const chargeStatus = vendorChargeStatusFromOrdinal(c.status);
                return (
                  <tr key={c.id}>
                    <td>{c.description}</td>
                    <td>{money(c.amount)}</td>
                    <td>{money(c.paidAmount)}</td>
                    <td>
                      <strong>{money(c.outstandingAmount)}</strong>
                    </td>
                    <td>
                      {c.dueDate ? dateOnly(c.dueDate) : "—"}
                      {c.isOverdue && (
                        <span
                          className="panel-role-tag panel-role-tag-inactive"
                          style={{ marginLeft: 6 }}
                        >
                          gecikib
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
                        {VENDOR_CHARGE_STATUS_LABELS[chargeStatus]}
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
                            Ödə
                          </button>
                        )}
                        {canManage && chargeStatus !== "Paid" && chargeStatus !== "Cancelled" && (
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            disabled={busy}
                            onClick={() => onCancel(c)}
                          >
                            Ləğv et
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
