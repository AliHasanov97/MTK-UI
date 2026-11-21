"use client";

import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { useCanDoEverything, useCanPay } from "../../lib/auth/roles";
import {
  cancelVendorCharge,
  searchVendorCharges,
  vendorChargeStatusFromOrdinal,
  type VendorChargeResponse,
} from "../../lib/api/vendorCharges";
import { getChargeAllocations, type ChargeAllocationResponse } from "../../lib/api/payments";
import { resolveVendorNames } from "../buildings/resolve";
import { useCreatedByMap } from "../shared/finance";
import { Modal } from "../Modal";
import { useConfirm } from "../../components/ConfirmDialog";
import { useErrorMessages } from "../shared/errors";
import { usePanelFormat } from "../shared/format";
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
  const t = useTranslations("panel.vendors");
  const tc = useTranslations("panel.common");
  const tShared = useTranslations("panel.sharedDebts");
  const confirm = useConfirm();
  const errorMessage = useErrorMessages();
  const fmt = usePanelFormat();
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
  }, [auth, reloadKey, errorMessage]);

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
    else vendorGroupMap.set(c.vendorId, { vendorId: c.vendorId, name: vendorNames[c.vendorId] ?? t("debts.vendorFallback"), charges: [c] });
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
    if (
      !(await confirm({
        message: t("debts.confirmCancel", { description: charge.description ?? "" }),
        tone: "danger",
      }))
    )
      return;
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
        eyebrow={t("debts.eyebrow")}
        title={t("debts.title")}
      >
        {t("debts.lead")}
      </PageHeader>

      <DebtSummaryGrid
        ariaLabel={t("debts.summaryAria")}
        openLabel={t("debts.openLabel")}
        openAmount={totalOpen}
        openCount={openCharges.length}
        overdueAmount={totalOverdue}
        overdueCount={overdue.length}
        paidLabel={t("debts.paidLabel")}
        paidAmount={totalPaid}
      />

      {error && <p className="ledger-alert" role="alert">{error}</p>}

      <section className="debt-filter-card" aria-label={t("debts.filterAria")}>
        <div className="debt-filter-title">
          <div>
            <h2>{t("debts.filterTitle")}</h2>
            <p>{t("debts.visibleCount", { count: visible.length })}</p>
          </div>
          <input
            className="panel-search debt-search"
            placeholder={t("debts.searchPlaceholder")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="debt-filter-options">
          <div className="ledger-segmented" role="group" aria-label={t("debts.scopeAria")}>
            {(["open", "all"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={scope === value}
                className={scope === value ? "active" : ""}
                onClick={() => setScope(value)}
              >
                {value === "open" ? t("debts.scopeOpen") : t("debts.scopeAll")}
              </button>
            ))}
          </div>
        </div>
      </section>

      {!charges ? (
        <div className="debt-charge-list" aria-label={t("debts.loadingList")}>
          {Array.from({ length: 4 }).map((_, index) => <div key={index} className="debt-charge-skeleton" />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="debt-empty">
          <span aria-hidden="true">₼</span>
          <strong>{scope === "open" ? t("debts.emptyOpenTitle") : t("debts.emptyNoneTitle")}</strong>
          <p>{scope === "open" ? t("debts.emptyOpenText") : t("debts.emptyNoneText")}</p>
        </div>
      ) : (
        <div className="debt-charge-list">
          {vendorGroups.map((group) => {
            const groupRemaining = group.charges.reduce(
              (sum, c) => (vendorChargeStatusFromOrdinal(c.status) === "Cancelled" ? sum : sum + c.outstandingAmount),
              0,
            );
            return (
              <article className="debt-charge-card debt-group-card" key={group.vendorId} aria-label={t("debts.groupAria", { name: group.name })}>
                <div className="debt-charge-top debt-group-head">
                  <div className="debt-resident">
                    <Link className="owner-link" href={`/panel/vendors/${group.vendorId}`}>
                      {group.name}
                    </Link>
                    <span>{t("debts.chargesCount", { count: group.charges.length })}</span>
                  </div>
                  <div className="debt-remaining debt-group-total">
                    <span>{t("debts.totalRemaining")}</span>
                    <strong className={groupRemaining > 0 ? "vendor-value-danger" : "vendor-value-ok"}>
                      {fmt.money(groupRemaining)}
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
                          {loadingAllocationsId === charge.id ? tc("loading") : t("debts.allocations")}
                        </button>
                        {canMakePayments && open && (
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-primary"
                            disabled={workingId === charge.id}
                            onClick={() => setPayCharge(charge)}
                          >
                            {t("debts.pay")}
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

      <p className="vendor-note">{t("debts.note")}</p>

      {selectedAllocationCharge && (
        <Modal title={t("debts.allocation.title")} onClose={() => setAllocationChargeId(null)} wide>
          <div className="transaction-document-modal">
            <section className="data-table-wrap purchase-detail-card">
              <h3>{t("debts.allocation.chargeInfo")}</h3>
              <dl className="purchase-meta">
                <div><dt>{t("debts.allocation.vendor")}</dt><dd>{vendorNames[selectedAllocationCharge.vendorId] ?? "—"}</dd></div>
                <div><dt>{t("debts.allocation.serviceAndPeriod")}</dt><dd>{selectedAllocationCharge.description ?? tShared("serviceCharge")} · {selectedAllocationCharge.period ?? "—"}</dd></div>
                <div><dt>{t("debts.allocation.chargeAmount")}</dt><dd>{fmt.money(selectedAllocationCharge.amount)}</dd></div>
                <div><dt>{t("debts.allocation.outstanding")}</dt><dd>{fmt.money(selectedAllocationCharge.outstandingAmount)}</dd></div>
              </dl>
            </section>

            <section className="data-table-wrap purchase-detail-card">
              <h3>{t("debts.allocation.payments")}</h3>
              {loadingAllocationsId === selectedAllocationCharge.id ? (
                <p className="panel-page-lead">{t("debts.allocation.loadingPayments")}</p>
              ) : (allocationsByCharge[selectedAllocationCharge.id]?.length ?? 0) === 0 ? (
                <p className="panel-page-lead">{t("debts.allocation.noPayments")}</p>
              ) : (
                <div className="owner-table-scroll">
                  <table className="data-table">
                    <thead><tr><th>{t("debts.allocation.paymentDate")}</th><th className="vendor-th-amount">{t("debts.allocation.amount")}</th><th>{t("debts.allocation.source")}</th><th>{t("debts.allocation.executedBy")}</th></tr></thead>
                    <tbody>
                      {(allocationsByCharge[selectedAllocationCharge.id] ?? []).map((allocation) => (
                        <tr key={allocation.id}>
                          <td>{fmt.dateTime(allocation.paymentDate)}</td>
                          <td className="vendor-amount">{fmt.money(allocation.allocatedAmount)}</td>
                          <td>
                            <StatusBadge status={allocation.isFromAdvance ? "partial" : "paid"}>
                              {allocation.isFromAdvance ? t("debts.allocation.fromAdvance") : t("debts.allocation.direct")}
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
