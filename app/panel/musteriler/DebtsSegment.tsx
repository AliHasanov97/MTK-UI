"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "../../lib/auth/AuthContext";
import { useCanDoEverything, useCanPay } from "../../lib/auth/roles";
import { searchCustomers } from "../../lib/api/customers";
import {
  cancelCustomerCharge,
  searchCustomerCharges,
  type CustomerChargeResponse,
} from "../../lib/api/customerCharges";
import { vendorChargeStatusFromOrdinal } from "../../lib/api/vendorCharges";
import { useConfirm } from "../../components/ConfirmDialog";
import { errorMessage } from "../shared/errors";
import { formatMoney } from "../shared/format";
import { DebtSummaryGrid } from "../shared/party-debts/DebtSummaryGrid";
import { DebtGroupTable } from "../shared/party-debts/DebtGroupTable";
import { CreateChargeModal } from "./CreateChargeModal";
import { ReceivePaymentModal } from "./ReceivePaymentModal";

const CHARGE_FETCH_SIZE = 500;

/** Müştəri borcları: xülasə, axtarış və müştəri üzrə qruplaşdırılmış cədvəl. */
export function DebtsSegment() {
  const auth = useAuth();
  const confirm = useConfirm();
  const canManage = useCanDoEverything();
  const canMakePayments = useCanPay();
  const [charges, setCharges] = useState<CustomerChargeResponse[] | null>(null);
  const [customerNames, setCustomerNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<"open" | "all">("open");
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [payCustomer, setPayCustomer] = useState<{ id: string; name: string; outstanding: number } | null>(null);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    const token = auth.accessToken;
    Promise.all([
      searchCustomerCharges(token, {
        sortCriteria: { columnName: "CreatedAt", direction: 1 },
        pageSize: CHARGE_FETCH_SIZE,
      }),
      searchCustomers(token, { pageSize: CHARGE_FETCH_SIZE }),
    ])
      .then(([chargeRes, customerRes]) => {
        setCharges(chargeRes.items);
        setCustomerNames(Object.fromEntries(customerRes.customers.map((c) => [c.id, c.name])));
        setError(null);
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
      const haystack = `${c.description ?? ""} ${c.period ?? ""} ${customerNames[c.customerId] ?? ""}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });

  const groupMap = new Map<string, { customerId: string; name: string; charges: CustomerChargeResponse[] }>();
  for (const c of visible) {
    const group = groupMap.get(c.customerId);
    if (group) group.charges.push(c);
    else groupMap.set(c.customerId, { customerId: c.customerId, name: customerNames[c.customerId] ?? "Müştəri", charges: [c] });
  }
  const groups = Array.from(groupMap.values());

  const openCharges = (charges ?? []).filter((c) => {
    const status = vendorChargeStatusFromOrdinal(c.status);
    return status !== "Paid" && status !== "Cancelled";
  });
  const totalOpen = openCharges.reduce((sum, c) => sum + c.outstandingAmount, 0);
  const overdue = openCharges.filter((c) => c.isOverdue);
  const totalOverdue = overdue.reduce((sum, c) => sum + c.outstandingAmount, 0);
  const totalPaid = (charges ?? []).reduce((sum, c) => sum + c.paidAmount, 0);

  async function handleCancel(charge: CustomerChargeResponse) {
    if (!(await confirm(`"${charge.description}" borcu ləğv edilsin?`))) return;
    setWorkingId(charge.id);
    setError(null);
    try {
      await cancelCustomerCharge(accessToken, charge.id);
      reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <div className="debt-page vendor-debt-page">
      <DebtSummaryGrid
        ariaLabel="Müştəri borclarının xülasəsi"
        openLabel="Gözlənilən daxilolma"
        openAmount={totalOpen}
        openCount={openCharges.length}
        overdueAmount={totalOverdue}
        overdueCount={overdue.length}
        paidLabel="Daxil olub"
        paidAmount={totalPaid}
      />

      {error && <p className="ledger-alert" role="alert">{error}</p>}

      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder="Müştəri, xidmət və ya dövr üzrə axtar"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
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
        {canMakePayments && (
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => setChargeOpen(true)}>
            + Borc yaz
          </button>
        )}
      </div>

      {!charges ? (
        <p className="panel-page-lead">Yüklənir…</p>
      ) : groups.length === 0 ? (
        <div className="debt-empty">
          <span aria-hidden="true">₼</span>
          <strong>{scope === "open" ? "Açıq borc yoxdur" : "Uyğun borc tapılmadı"}</strong>
          <p>
            Müştəri borcları müqavilə üzrə hər ayın 1-də avtomatik yaranır, istəsəniz «Borc yaz» ilə əl ilə də əlavə edə bilərsiniz.
          </p>
        </div>
      ) : (
        <div className="debt-charge-list">
          {groups.map((group) => {
            const groupRemaining = group.charges.reduce(
              (sum, c) => (vendorChargeStatusFromOrdinal(c.status) === "Cancelled" ? sum : sum + c.outstandingAmount),
              0,
            );
            return (
              <article className="debt-charge-card debt-group-card" key={group.customerId} aria-label={`${group.name} borcları`}>
                <div className="debt-charge-top debt-group-head">
                  <div className="debt-resident">
                    <Link className="owner-link" href={`/panel/musteriler/${group.customerId}`}>
                      {group.name}
                    </Link>
                    <span>{group.charges.length} haqq</span>
                  </div>
                  <div className="debt-remaining debt-group-total">
                    <span>Ümumi qalıq</span>
                    <strong className={groupRemaining > 0 ? "vendor-value-danger" : "vendor-value-ok"}>
                      {formatMoney(groupRemaining)}
                    </strong>
                    {canMakePayments && (
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm panel-btn-primary"
                        onClick={() => setPayCustomer({ id: group.customerId, name: group.name, outstanding: groupRemaining })}
                      >
                        Ödəniş qəbul et
                      </button>
                    )}
                  </div>
                </div>

                <DebtGroupTable
                  charges={group.charges}
                  canManage={canManage}
                  canPay={canMakePayments}
                  workingId={workingId}
                  onCancel={handleCancel}
                />
              </article>
            );
          })}
        </div>
      )}

      <p className="vendor-note">
        Müştəri ödənişləri tranzaksiyalar jurnalında gəlir kimi göstərilir. Borcdan artıq ödəniş avans kimi qalır və növbəti borca avtomatik tətbiq olunur.
      </p>

      {chargeOpen && (
        <CreateChargeModal
          onClose={() => setChargeOpen(false)}
          onSaved={() => {
            setChargeOpen(false);
            reload();
          }}
        />
      )}

      {payCustomer && (
        <ReceivePaymentModal
          customer={payCustomer}
          onClose={() => setPayCustomer(null)}
          onSaved={() => {
            setPayCustomer(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
