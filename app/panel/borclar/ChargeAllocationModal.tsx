"use client";

import { formatDateTime } from "../../lib/format";
import type { ChargeAllocationResponse, ChargeResponse } from "../../lib/api/payments";
import { Modal } from "../Modal";
import { EntityLink, partyHref, propertyHref } from "../EntityLinks";
import { formatMoney } from "../shared/format";
import { StatusBadge } from "../shared/ui/StatusBadge";
import { useCreatedBy } from "../shared/finance";

// Haqqın özünü kim yaradıb — modal daxilində ayrıca komponent kimi render olunur
// (useCreatedBy-ni birbaşa .map() içində çağırmaq Rules of Hooks-u pozardı).
function ChargeCreatedByLine({ accessToken, chargeId }: { accessToken: string; chargeId: string }) {
  const createdBy = useCreatedBy(accessToken, "Charge", chargeId);
  if (!createdBy) return null;
  return (
    <p className="vendor-note" style={{ margin: "0 0 10px" }}>
      Haqqı yaradan: <strong>{createdBy}</strong>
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
  return (
    <Modal title="Ödəniş bölgüsü" onClose={onClose} wide>
      <div className="transaction-document-modal">
        <section className="data-table-wrap purchase-detail-card">
          <h3>Haqq məlumatı</h3>
          <dl className="purchase-meta">
            <div><dt>Sakin</dt><dd><EntityLink href={partyHref(charge)}>{charge.partyName}</EntityLink></dd></div>
            <div><dt>Əmlak və dövr</dt><dd><EntityLink href={propertyHref(charge)}>{charge.propertyLabel}</EntityLink> · {charge.period ?? "—"}</dd></div>
            <div><dt>Haqqın məbləği</dt><dd>{formatMoney(charge.amount)}</dd></div>
            <div><dt>Qalıq borc</dt><dd>{formatMoney(charge.amount - charge.paidAmount)}</dd></div>
          </dl>
          <ChargeCreatedByLine accessToken={accessToken} chargeId={charge.id} />
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h3>Ödənişlər</h3>
          {loading ? (
            <p className="panel-page-lead">Ödəniş məlumatları yüklənir…</p>
          ) : allocations.length === 0 ? (
            <p className="panel-page-lead">Bu haqqa hələ ödəniş tətbiq olunmayıb.</p>
          ) : (
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead><tr><th>Ödəniş tarixi</th><th className="vendor-th-amount">Məbləğ</th><th>Mənbə</th><th>İcra edən</th></tr></thead>
                <tbody>
                  {allocations.map((allocation) => (
                    <tr key={allocation.id}>
                      <td>{formatDateTime(allocation.paymentDate)}</td>
                      <td className="vendor-amount">{formatMoney(allocation.allocatedAmount)}</td>
                      <td>
                        <StatusBadge status={allocation.isFromAdvance ? "partial" : "paid"}>
                          {allocation.isFromAdvance ? "Avansdan" : "Birbaşa ödəniş"}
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
