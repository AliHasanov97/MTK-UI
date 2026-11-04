"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "../../lib/auth/AuthContext";
import { useCanDoEverything, useCanPay } from "../../lib/auth/roles";
import {
  cancelVendorCharge,
  searchVendorCharges,
  vendorChargeStatusFromOrdinal,
  type VendorChargeResponse,
} from "../../lib/api/vendorCharges";
import { getChargeAllocations, type ChargeAllocationResponse } from "../../lib/api/payments";
import { formatDateTime } from "../../lib/format";
import { resolveVendorNames } from "../binalar/resolve";
import { useCreatedByMap } from "../shared/finance";
import { Modal } from "../Modal";
import { useConfirm } from "../../components/ConfirmDialog";
import { errorMessage } from "../shared/errors";
import { formatMoney } from "../shared/format";
import { StatusBadge } from "../shared/ui/StatusBadge";
import { PageHeader } from "../shared/ui/PageHeader";
import { DebtSummaryGrid } from "../shared/party-debts/DebtSummaryGrid";
import { DebtGroupTable } from "../shared/party-debts/DebtGroupTable";
import { PayVendorChargeModal } from "./PayVendorChargeModal";

// Same pattern as the ledger: one big pull, filtered client-side. The generic
// QueryFilter path can't be trusted for statuses across modules, and stats need
// the full picture anyway.
const CHARGE_FETCH_SIZE = 500;

/** Tədarükçü borcları: xülasə, filtrlər, qruplar və ödəniş bölgüsü. */
export function DebtsSegment() {
  const auth = useAuth();
  const confirm = useConfirm();
  const canManage = useCanDoEverything();
  const canMakePayments = useCanPay();
  const [charges, setCharges] = useState<VendorChargeResponse[] | null>(null);
  const [vendorNames, setVendorNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<"open" | "all">("open");
  const [search, setSearch] = useState("");
  const [payCharge, setPayCharge] = useState<VendorChargeResponse | null>(null);
  const [allocationChargeId, setAllocationChargeId] = useState<string | null>(null);
  const [allocationsByCharge, setAllocationsByCharge] = useState<Record<string, ChargeAllocationResponse[]>>({});
  const [loadingAllocationsId, setLoadingAllocationsId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const allocationCreators = useCreatedByMap(auth.status === "authenticated" ? auth.accessToken : "", "PaymentAllocation");

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    searchVendorCharges(auth.accessToken, {
      sortCriteria: { columnName: "CreatedAt", direction: 1 },
      pageSize: CHARGE_FETCH_SIZE,
    })
      .then((res) => {
        setCharges(res.items);
        setError(null);
        return resolveVendorNames(auth.accessToken, res.items.map((c) => c.vendorId));
      })
      .then((names) => {
        if (names) setVendorNames((prev) => ({ ...prev, ...names }));
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, reloadKey]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  const term = search.trim().toLowerCase();
  const visible = (charges ?? []).filter((c) => {
    const status = vendorChargeStatusFromOrdinal(c.status);
    if (scope === "open" && (status === "Paid" || status === "Cancelled")) return false;
    if (term) {
      const vendor = vendorNames[c.vendorId] ?? "";
      const haystack = `${c.description} ${c.period ?? ""} ${vendor}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });

  // Tədarükçüyə görə qruplaşdırma
  const vendorGroupMap = new Map<string, { vendorId: string; name: string; charges: VendorChargeResponse[] }>();
  for (const c of visible) {
    const group = vendorGroupMap.get(c.vendorId);
    if (group) group.charges.push(c);
    else vendorGroupMap.set(c.vendorId, { vendorId: c.vendorId, name: vendorNames[c.vendorId] ?? "Tədarükçü", charges: [c] });
  }
  const vendorGroups = Array.from(vendorGroupMap.values());

  const openCharges = (charges ?? []).filter((c) => {
    const status = vendorChargeStatusFromOrdinal(c.status);
    return status !== "Paid" && status !== "Cancelled";
  });
  const totalOpen = openCharges.reduce((sum, c) => sum + c.outstandingAmount, 0);
  const overdue = openCharges.filter((c) => c.isOverdue);
  const totalOverdue = overdue.reduce((sum, c) => sum + c.outstandingAmount, 0);
  const totalPaid = (charges ?? []).reduce((sum, c) => sum + c.paidAmount, 0);
  const selectedAllocationCharge = charges?.find((charge) => charge.id === allocationChargeId) ?? null;

  function openAllocations(chargeId: string) {
    setAllocationChargeId(chargeId);
    if (allocationsByCharge[chargeId]) return;
    setLoadingAllocationsId(chargeId);
    getChargeAllocations(accessToken, chargeId)
      .then((allocations) => setAllocationsByCharge((current) => ({ ...current, [chargeId]: allocations })))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoadingAllocationsId(null));
  }

  async function handleCancel(charge: VendorChargeResponse) {
    if (!(await confirm(`"${charge.description}" borcu ləğv edilsin?`))) return;
    setWorkingId(charge.id);
    setError(null);
    try {
      await cancelVendorCharge(accessToken, charge.id);
      reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <div className="debt-page vendor-debt-page">
      <PageHeader
        className="debt-page-heading"
        eyebrow="TƏDARÜKÇÜLƏR · MALİYYƏ"
        title="Tədarükçü borcları"
      >
        Açıq xidmət haqları, gecikmələr və tədarükçülərə edilən ödənişlər.
      </PageHeader>

      <DebtSummaryGrid
        ariaLabel="Tədarükçü borclarının xülasəsi"
        openLabel="Açıq borc"
        openAmount={totalOpen}
        openCount={openCharges.length}
        overdueAmount={totalOverdue}
        overdueCount={overdue.length}
        paidLabel="Ödənilmiş"
        paidAmount={totalPaid}
      />

      {error && <p className="ledger-alert" role="alert">{error}</p>}

      <section className="debt-filter-card" aria-label="Tədarükçü borclarının axtarışı və filtrləri">
        <div className="debt-filter-title">
          <div>
            <h2>Borc siyahısı</h2>
            <p>{visible.length} haqq göstərilir</p>
          </div>
          <input
            className="panel-search debt-search"
            placeholder="Tədarükçü, xidmət və ya dövr üzrə axtar"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="debt-filter-options">
          <div className="ledger-segmented" role="group" aria-label="Borc əhatəsi">
            {(["open", "all"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={scope === value}
                className={scope === value ? "active" : ""}
                onClick={() => setScope(value)}
              >
                {value === "open" ? "Açıq borclar" : "Hamısı"}
              </button>
            ))}
          </div>
        </div>
      </section>

      {!charges ? (
        <div className="debt-charge-list" aria-label="Borclar yüklənir">
          {Array.from({ length: 4 }).map((_, index) => <div key={index} className="debt-charge-skeleton" />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="debt-empty">
          <span aria-hidden="true">₼</span>
          <strong>{scope === "open" ? "Açıq borc yoxdur" : "Uyğun borc tapılmadı"}</strong>
          <p>{scope === "open" ? "Bütün borclar ödənilib və ya ləğv edilib." : "Axtarışı dəyişin və ya başqa filtri seçin."}</p>
        </div>
      ) : (
        <div className="debt-charge-list">
          {vendorGroups.map((group) => {
            const groupRemaining = group.charges.reduce(
              (sum, c) => (vendorChargeStatusFromOrdinal(c.status) === "Cancelled" ? sum : sum + c.outstandingAmount),
              0,
            );
            return (
              <article className="debt-charge-card debt-group-card" key={group.vendorId} aria-label={`${group.name} borcları`}>
                <div className="debt-charge-top debt-group-head">
                  <div className="debt-resident">
                    <Link className="owner-link" href={`/panel/tedarukculer/${group.vendorId}`}>
                      {group.name}
                    </Link>
                    <span>{group.charges.length} haqq</span>
                  </div>
                  <div className="debt-remaining debt-group-total">
                    <span>Ümumi qalıq</span>
                    <strong className={groupRemaining > 0 ? "vendor-value-danger" : "vendor-value-ok"}>
                      {formatMoney(groupRemaining)}
                    </strong>
                  </div>
                </div>

                <DebtGroupTable
                  charges={group.charges}
                  canManage={canManage}
                  canPay={canMakePayments}
                  workingId={workingId}
                  actionsWrapperClassName="debt-charge-actions"
                  onCancel={handleCancel}
                  renderRowActions={(charge) => {
                    const status = vendorChargeStatusFromOrdinal(charge.status);
                    const open = status === "Unpaid" || status === "PartiallyPaid";
                    return (
                      <>
                        <button
                          type="button"
                          className="panel-btn panel-btn-sm"
                          aria-haspopup="dialog"
                          onClick={() => openAllocations(charge.id)}
                        >
                          {loadingAllocationsId === charge.id ? "Yüklənir…" : "Bölgü"}
                        </button>
                        {canMakePayments && open && (
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-primary"
                            disabled={workingId === charge.id}
                            onClick={() => setPayCharge(charge)}
                          >
                            Ödə
                          </button>
                        )}
                      </>
                    );
                  }}
                />
              </article>
            );
          })}
        </div>
      )}

      <p className="vendor-note">
        Xidmət borcları (texniki baxış, sığorta və s.) hər ayın 1-də avtomatik yaranır. Ödənişlər tranzaksiyalar jurnalında xərc kimi göstərilir.
      </p>

      {selectedAllocationCharge && (
        <Modal title="Ödəniş bölgüsü" onClose={() => setAllocationChargeId(null)} wide>
          <div className="transaction-document-modal">
            <section className="data-table-wrap purchase-detail-card">
              <h3>Haqq məlumatı</h3>
              <dl className="purchase-meta">
                <div><dt>Tədarükçü</dt><dd>{vendorNames[selectedAllocationCharge.vendorId] ?? "—"}</dd></div>
                <div><dt>Xidmət və dövr</dt><dd>{selectedAllocationCharge.description ?? "Xidmət borcu"} · {selectedAllocationCharge.period ?? "—"}</dd></div>
                <div><dt>Haqqın məbləği</dt><dd>{formatMoney(selectedAllocationCharge.amount)}</dd></div>
                <div><dt>Qalıq borc</dt><dd>{formatMoney(selectedAllocationCharge.outstandingAmount)}</dd></div>
              </dl>
            </section>

            <section className="data-table-wrap purchase-detail-card">
              <h3>Ödənişlər</h3>
              {loadingAllocationsId === selectedAllocationCharge.id ? (
                <p className="panel-page-lead">Ödəniş məlumatları yüklənir…</p>
              ) : (allocationsByCharge[selectedAllocationCharge.id]?.length ?? 0) === 0 ? (
                <p className="panel-page-lead">Bu borca hələ ödəniş tətbiq olunmayıb.</p>
              ) : (
                <div className="owner-table-scroll">
                  <table className="data-table">
                    <thead><tr><th>Ödəniş tarixi</th><th className="vendor-th-amount">Məbləğ</th><th>Mənbə</th><th>İcra edən</th></tr></thead>
                    <tbody>
                      {(allocationsByCharge[selectedAllocationCharge.id] ?? []).map((allocation) => (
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
      )}

      {payCharge && (
        <PayVendorChargeModal
          charge={payCharge}
          onClose={() => setPayCharge(null)}
          onSaved={() => {
            setPayCharge(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
