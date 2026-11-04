"use client";

import Link from "next/link";
import { formatDateTime } from "../../lib/format";
import {
  CHARGE_STATUS_LABELS,
  chargeStatusFromOrdinal,
  type ChargeAllocationResponse,
  type ChargeResponse,
  type PropertyTypeKey,
} from "../../lib/api/payments";
import { EntityLink, propertyHref } from "../EntityLinks";
import { formatMoney } from "../shared/format";
import { StatusBadge } from "../shared/ui/StatusBadge";
import { PayButton } from "../shared/finance";

/** Bir sahibin haqları: qrup başlığı, qalıq və sətir əməliyyatları. */
export function ChargeGroupCard({
  group,
  allocationsByCharge,
  loadingId,
  onToggleAllocations,
  onPaid,
}: {
  group: { ownerId: string; name: string; charges: ChargeResponse[] };
  allocationsByCharge: Record<string, ChargeAllocationResponse[]>;
  loadingId: string | null;
  onToggleAllocations: (chargeId: string) => void;
  onPaid: () => void;
}) {
  const groupRemaining = group.charges.reduce((sum, c) => {
    const s = chargeStatusFromOrdinal(c.status);
    return s === "Cancelled" ? sum : sum + (c.amount - c.paidAmount);
  }, 0);

  return (
    <article className="debt-charge-card debt-group-card" aria-label={`${group.name} borcları`}>
      <div className="debt-charge-top debt-group-head">
        <div className="debt-resident">
          <Link className="owner-link" href={`/panel/binalar/sahibler/${group.ownerId}`}>
            {group.name}
          </Link>
          <span>{group.charges.length} haqq</span>
        </div>
        <div className="debt-charge-actions">
          <PayButton
            ownerId={group.ownerId}
            balance={-groupRemaining}
            label="Hesaba ödəniş əlavə et"
            alwaysEnabled
            onPaid={onPaid}
          />
        </div>
        <div className="debt-remaining debt-group-total">
          <span>Səhifədə qalıq</span>
          <strong className={groupRemaining > 0 ? "vendor-value-danger" : "vendor-value-ok"}>
            {formatMoney(groupRemaining)}
          </strong>
        </div>
      </div>

      <div className="owner-table-scroll">
        <table className="data-table debt-group-table">
          <thead>
            <tr>
              <th>Əmlak</th>
              <th>Dövr</th>
              <th className="vendor-th-amount">Məbləğ</th>
              <th className="vendor-th-amount">Ödənilib</th>
              <th className="vendor-th-amount">Qalıq</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {group.charges.map((c) => {
              const status = chargeStatusFromOrdinal(c.status);
              const remaining = c.amount - c.paidAmount;
              const propertyType: PropertyTypeKey | undefined = c.apartmentId
                ? "Apartment"
                : c.garageId
                  ? "Garage"
                  : undefined;
              const propertyId = c.apartmentId ?? c.garageId ?? undefined;
              const fromAdvance = (allocationsByCharge[c.id] ?? []).some(
                (allocation) => new Date(allocation.paymentDate) < new Date(c.issuedOn),
              );
              return (
                <tr key={c.id}>
                  <td data-label="Əmlak">
                    <EntityLink href={propertyHref(c)}>{c.propertyLabel}</EntityLink>
                    {c.description && <div className="vendor-note">{c.description}</div>}
                    {fromAdvance && <div className="debt-advance-note">Avansdan ödənilib</div>}
                  </td>
                  <td data-label="Dövr">
                    {c.period || "—"}
                    <div className="vendor-note">{formatDateTime(c.issuedOn)}</div>
                  </td>
                  <td className="vendor-amount" data-label="Məbləğ">{formatMoney(c.amount)}</td>
                  <td className="vendor-amount" data-label="Ödənilib">{formatMoney(c.paidAmount)}</td>
                  <td data-label="Qalıq" className={`vendor-amount ${remaining > 0 ? "vendor-value-danger" : "vendor-value-ok"}`}>
                    {formatMoney(remaining)}
                  </td>
                  <td data-label="Status">
                    <StatusBadge
                      status={
                        status === "Paid" ? "paid" : status === "PartiallyPaid" ? "partial" : "open"
                      }
                    >
                      {CHARGE_STATUS_LABELS[status]}
                    </StatusBadge>
                  </td>
                  <td>
                    <div className="debt-charge-actions">
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm"
                        aria-haspopup="dialog"
                        onClick={() => onToggleAllocations(c.id)}
                      >
                        {loadingId === c.id ? "Yüklənir…" : "Bölgü"}
                      </button>
                      {remaining > 0 && (
                        <PayButton
                          ownerId={c.ownerId}
                          propertyId={propertyId}
                          propertyType={propertyType}
                          balance={-remaining}
                          onPaid={onPaid}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </article>
  );
}
