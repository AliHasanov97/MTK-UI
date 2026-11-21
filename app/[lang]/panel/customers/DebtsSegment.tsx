"use client";

import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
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
import { useErrorMessages } from "../shared/errors";
import { usePanelFormat } from "../shared/format";
import { DebtSummaryGrid } from "../shared/party-debts/DebtSummaryGrid";
import { DebtGroupTable } from "../shared/party-debts/DebtGroupTable";
import { CreateChargeModal } from "./CreateChargeModal";
import { ReceivePaymentModal } from "./ReceivePaymentModal";

const CHARGE_FETCH_SIZE = 500;

/** Müştəri borcları: xülasə, axtarış və müştəri üzrə qruplaşdırılmış cədvəl. */
export function DebtsSegment() {
  const auth = useAuth();
  const t = useTranslations("panel.customers");
  const tc = useTranslations("panel.common");
  const confirm = useConfirm();
  const errorMessage = useErrorMessages();
  const fmt = usePanelFormat();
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
  }, [auth, reloadKey, errorMessage]);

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
    else groupMap.set(c.customerId, { customerId: c.customerId, name: customerNames[c.customerId] ?? t("debts.customerFallback"), charges: [c] });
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

      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("debts.searchPlaceholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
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
        {canMakePayments && (
          <button type="button" className="panel-btn panel-btn-primary" onClick={() => setChargeOpen(true)}>
            {t("debts.writeCharge")}
          </button>
        )}
      </div>

      {!charges ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : groups.length === 0 ? (
        <div className="debt-empty">
          <span aria-hidden="true">₼</span>
          <strong>{scope === "open" ? t("debts.emptyOpenTitle") : t("debts.emptyNoneTitle")}</strong>
          <p>{t("debts.emptyText")}</p>
        </div>
      ) : (
        <div className="debt-charge-list">
          {groups.map((group) => {
            const groupRemaining = group.charges.reduce(
              (sum, c) => (vendorChargeStatusFromOrdinal(c.status) === "Cancelled" ? sum : sum + c.outstandingAmount),
              0,
            );
            return (
              <article className="debt-charge-card debt-group-card" key={group.customerId} aria-label={t("debts.groupAria", { name: group.name })}>
                <div className="debt-charge-top debt-group-head">
                  <div className="debt-resident">
                    <Link className="owner-link" href={`/panel/customers/${group.customerId}`}>
                      {group.name}
                    </Link>
                    <span>{t("debts.chargesCount", { count: group.charges.length })}</span>
                  </div>
                  <div className="debt-remaining debt-group-total">
                    <span>{t("debts.totalRemaining")}</span>
                    <strong className={groupRemaining > 0 ? "vendor-value-danger" : "vendor-value-ok"}>
                      {fmt.money(groupRemaining)}
                    </strong>
                    {canMakePayments && (
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm panel-btn-primary"
                        onClick={() => setPayCustomer({ id: group.customerId, name: group.name, outstanding: groupRemaining })}
                      >
                        {t("debts.receivePayment")}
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

      <p className="vendor-note">{t("debts.note")}</p>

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
