"use client";

import { useTranslations } from "next-intl";
import type { ChargeAllocationResponse, ChargeResponse } from "../../lib/api/payments";
import { Modal } from "../Modal";
import { EntityLink, partyHref, propertyHref } from "../EntityLinks";
import { usePanelFormat } from "../shared/format";
import { StatusBadge } from "../shared/ui/StatusBadge";
import { useCreatedBy } from "../shared/finance";

// Haqqın özünü kim yaradıb — modal daxilində ayrıca komponent kimi render olunur
// (useCreatedBy-ni birbaşa .map() içində çağırmaq Rules of Hooks-u pozardı).
function ChargeCreatedByLine({ accessToken, chargeId }: { accessToken: string; chargeId: string }) {
  const t = useTranslations("panel.debts");
  const createdBy = useCreatedBy(accessToken, "Charge", chargeId);
  if (!createdBy) return null;
  return (
    <p className="vendor-note" style={{ margin: "0 0 10px" }}>
      {t("allocation.createdBy")}: <strong>{createdBy}</strong>
    </p>
  );
}

/** Bir haqqı hansı ödənişlərin (avans və ya birbaşa) bağladığını göstərir. */
export function ChargeAllocationModal({
  charge,
  accessToken,
  allocations,
  loading,
  allocationCreators,
  onClose,
}: {
  charge: ChargeResponse;
  accessToken: string;
  allocations: ChargeAllocationResponse[];
  loading: boolean;
  allocationCreators: Record<string, string>;
  onClose: () => void;
}) {
  const t = useTranslations("panel.debts");
  const fmt = usePanelFormat();

  return (
    <Modal title={t("allocation.title")} onClose={onClose} wide>
      <div className="transaction-document-modal">
        <section className="data-table-wrap purchase-detail-card">
          <h3>{t("allocation.chargeInfo")}</h3>
          <dl className="purchase-meta">
            <div><dt>{t("allocation.resident")}</dt><dd><EntityLink href={partyHref(charge)}>{charge.partyName}</EntityLink></dd></div>
            <div><dt>{t("allocation.propertyAndPeriod")}</dt><dd><EntityLink href={propertyHref(charge)}>{charge.propertyLabel}</EntityLink> · {charge.period ?? "—"}</dd></div>
            <div><dt>{t("allocation.chargeAmount")}</dt><dd>{fmt.money(charge.amount)}</dd></div>
            <div><dt>{t("allocation.outstanding")}</dt><dd>{fmt.money(charge.amount - charge.paidAmount)}</dd></div>
          </dl>
          <ChargeCreatedByLine accessToken={accessToken} chargeId={charge.id} />
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h3>{t("allocation.payments")}</h3>
          {loading ? (
            <p className="panel-page-lead">{t("allocation.loadingPayments")}</p>
          ) : allocations.length === 0 ? (
            <p className="panel-page-lead">{t("allocation.noPayments")}</p>
          ) : (
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead><tr><th>{t("allocation.paymentDate")}</th><th className="vendor-th-amount">{t("allocation.amount")}</th><th>{t("allocation.source")}</th><th>{t("allocation.executedBy")}</th></tr></thead>
                <tbody>
                  {allocations.map((allocation) => (
                    <tr key={allocation.id}>
                      <td>{fmt.dateTime(allocation.paymentDate)}</td>
                      <td className="vendor-amount">{fmt.money(allocation.allocatedAmount)}</td>
                      <td>
                        <StatusBadge status={allocation.isFromAdvance ? "partial" : "paid"}>
                          {allocation.isFromAdvance ? t("allocation.fromAdvance") : t("allocation.direct")}
                        </StatusBadge>
                      </td>
                      <td>{allocationCreators[allocation.id] ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}
