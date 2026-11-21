"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import {
  chargeStatusFromOrdinal,
  type ChargeAllocationResponse,
  type ChargeResponse,
  type PropertyTypeKey,
} from "../../lib/api/payments";
import { EntityLink, propertyHref } from "../EntityLinks";
import { usePanelFormat } from "../shared/format";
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
  const t = useTranslations("panel.debts");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const statusLabel = (value: string) => (t.has(`status.${value}`) ? t(`status.${value}`) : value);

  const groupRemaining = group.charges.reduce((sum, c) => {
    const s = chargeStatusFromOrdinal(c.status);
    return s === "Cancelled" ? sum : sum + (c.amount - c.paidAmount);
  }, 0);

  return (
    <article className="debt-charge-card debt-group-card" aria-label={t("groupAria", { name: group.name })}>
      <div className="debt-charge-top debt-group-head">
        <div className="debt-resident">
          <Link className="owner-link" href={`/panel/buildings/owners/${group.ownerId}`}>
            {group.name}
          </Link>
          <span>{t("chargesCount", { count: group.charges.length })}</span>
        </div>
        <div className="debt-charge-actions">
          <PayButton
            ownerId={group.ownerId}
            balance={-groupRemaining}
            label={t("addPaymentToAccount")}
            alwaysEnabled
            onPaid={onPaid}
          />
        </div>
        <div className="debt-remaining debt-group-total">
          <span>{t("pageRemaining")}</span>
          <strong className={groupRemaining > 0 ? "vendor-value-danger" : "vendor-value-ok"}>
            {fmt.money(groupRemaining)}
          </strong>
        </div>
      </div>

      <div className="owner-table-scroll">
        <table className="data-table debt-group-table">
          <thead>
            <tr>
              <th>{t("columns.property")}</th>
              <th>{t("columns.period")}</th>
              <th className="vendor-th-amount">{t("columns.amount")}</th>
              <th className="vendor-th-amount">{t("columns.paid")}</th>
              <th className="vendor-th-amount">{t("columns.outstanding")}</th>
              <th>{t("columns.status")}</th>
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
                  <td data-label={t("columns.property")}>
                    <EntityLink href={propertyHref(c)}>{c.propertyLabel}</EntityLink>
                    {c.description && <div className="vendor-note">{c.description}</div>}
                    {fromAdvance && <div className="debt-advance-note">{t("paidFromAdvance")}</div>}
                  </td>
                  <td data-label={t("columns.period")}>
                    {c.period || "—"}
                    <div className="vendor-note">{fmt.dateTime(c.issuedOn)}</div>
                  </td>
                  <td className="vendor-amount" data-label={t("columns.amount")}>{fmt.money(c.amount)}</td>
                  <td className="vendor-amount" data-label={t("columns.paid")}>{fmt.money(c.paidAmount)}</td>
                  <td data-label={t("columns.outstanding")} className={`vendor-amount ${remaining > 0 ? "vendor-value-danger" : "vendor-value-ok"}`}>
                    {fmt.money(remaining)}
                  </td>
                  <td data-label={t("columns.status")}>
                    <StatusBadge
                      status={
                        status === "Paid" ? "paid" : status === "PartiallyPaid" ? "partial" : "open"
                      }
                    >
                      {statusLabel(status)}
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
                        {loadingId === c.id ? tc("loading") : t("allocations")}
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
