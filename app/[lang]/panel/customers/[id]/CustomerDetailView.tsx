"use client";

import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useCanDoEverything, useCanPay } from "../../../lib/auth/roles";
import { QueryComparisonType } from "../../../lib/api/buildings";
import {
  contractStatusFromOrdinal,
  searchContracts,
  type ContractListItem,
} from "../../../lib/api/contracts";
import {
  customerTypeFromOrdinal,
  getCustomer,
  getCustomerBalance,
  type CustomerBalanceResponse,
  type CustomerResponse,
} from "../../../lib/api/customers";
import {
  cancelCustomerCharge,
  getChargesByCustomer,
  getPaymentsByCustomer,
  type CustomerChargeResponse,
} from "../../../lib/api/customerCharges";
import { vendorChargeStatusFromOrdinal } from "../../../lib/api/vendorCharges";
import type { PaymentResponse } from "../../../lib/api/payments";
import { PaymentsTable, lastPaymentDate, useCreatedBy } from "../../shared/finance";
import { CreateChargeModal } from "../CreateChargeModal";
import { ReceivePaymentModal } from "../ReceivePaymentModal";
import { useConfirm } from "../../../components/ConfirmDialog";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";
import { StatusBadge } from "../../shared/ui/StatusBadge";
import { useAccessToken } from "../../shared/hooks/useAccessToken";

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function CustomerDetailView({ customerId }: { customerId: string }) {
  const authToken = useAccessToken();
  const t = useTranslations("panel.customers");
  const tc = useTranslations("panel.common");
  const tContracts = useTranslations("panel.contracts");
  const tStatus = useTranslations("panel.sharedDebts");
  const confirm = useConfirm();
  const errorMessage = useErrorMessages({ notFound: t("detail.notFound") });
  const fmt = usePanelFormat();
  const canMakePayments = useCanPay();
  const canManage = useCanDoEverything();
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [charges, setCharges] = useState<CustomerChargeResponse[]>([]);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [contracts, setContracts] = useState<ContractListItem[]>([]);
  const [balance, setBalance] = useState<CustomerBalanceResponse | null>(null);
  const [relatedError, setRelatedError] = useState<string | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [chargeOpen, setChargeOpen] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const createdBy = useCreatedBy(!!authToken ? authToken : "", "Customer", customerId);

  const load = useCallback(() => {
    if (!authToken) return;
    getCustomer(authToken, customerId)
      .then((res) => {
        setCustomer(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [authToken, customerId, errorMessage]);

  useEffect(() => {
    load();
  }, [load]);

  const loadRelated = useCallback(() => {
    if (!authToken) return;
    const token = authToken;

    // Hər bölmə ayrıca yüklənir: biri uğursuz olsa digərləri yenə də görünür, xəta isə gizlədilmir.
    Promise.allSettled([
      getChargesByCustomer(token, customerId),
      getPaymentsByCustomer(token, customerId),
      getCustomerBalance(token, customerId),
      searchContracts(token, {
        filters: [{ columnName: "customerId", comparison: QueryComparisonType.Equals, value: customerId }],
        pageSize: 100,
      }),
    ]).then(([chargeRes, paymentRes, balanceRes, contractRes]) => {
      const failures: string[] = [];

      if (chargeRes.status === "fulfilled") setCharges(chargeRes.value);
      else failures.push(`${t("detail.related.debts")}: ${errorMessage(chargeRes.reason)}`);

      if (paymentRes.status === "fulfilled") setPayments(paymentRes.value);
      else failures.push(`${t("detail.related.payments")}: ${errorMessage(paymentRes.reason)}`);

      if (balanceRes.status === "fulfilled") setBalance(balanceRes.value);
      else failures.push(`${t("detail.related.advance")}: ${errorMessage(balanceRes.reason)}`);

      if (contractRes.status === "fulfilled") setContracts(contractRes.value.contracts);
      else failures.push(`${t("detail.related.contracts")}: ${errorMessage(contractRes.reason)}`);

      setRelatedError(failures.length > 0 ? failures.join(" · ") : null);
    });
  }, [authToken, customerId, t, errorMessage]);

  useEffect(() => {
    loadRelated();
  }, [loadRelated, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  if (!authToken) return null;
  const accessToken = authToken;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!customer) {
    return <p className="panel-page-lead">{tc("loading")}</p>;
  }

  const sortedCharges = [...charges].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const openCharges = charges.filter((c) => {
    const status = vendorChargeStatusFromOrdinal(c.status);
    return status !== "Paid" && status !== "Cancelled";
  });
  const totalOpen = openCharges.reduce((sum, c) => sum + c.outstandingAmount, 0);
  const overdue = openCharges.filter((c) => c.isOverdue);
  const totalOverdue = overdue.reduce((sum, c) => sum + c.outstandingAmount, 0);
  const lastPayment = lastPaymentDate(payments);
  const typeLabel = (value: string) => (t.has(`type.${value}`) ? t(`type.${value}`) : value);
  const contractStatusLabel = (value: string) =>
    tContracts.has(`status.${value}`) ? tContracts(`status.${value}`) : value;
  const chargeStatusLabel = (value: string) =>
    tStatus.has(`status.${value}`) ? tStatus(`status.${value}`) : value;

  async function handleCancel(charge: CustomerChargeResponse) {
    if (
      !(await confirm({
        message: t("detail.confirmCancel", { description: charge.description ?? "" }),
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
    <div className="owner-dashboard">
      <Link className="owner-back-link" href="/panel/customers">
        {t("detail.back")}
      </Link>

      {relatedError && (
        <p className="ledger-alert" role="alert">
          {relatedError}
        </p>
      )}

      <div className="owner-hero">
        <div className="owner-hero-top">
          <div className="owner-avatar">{initials(customer.name)}</div>
          <div className="owner-hero-body">
            <h2>{customer.name}</h2>
            <div className="owner-hero-meta">
              <span>{typeLabel(customerTypeFromOrdinal(customer.customerType))}</span>
              {customer.voen && <span>{t("detail.voen", { value: customer.voen })}</span>}
              {customer.director && <span>{customer.director}</span>}
              {customer.phone && <span>{customer.phone}</span>}
              {customer.email && <span>{customer.email}</span>}
              {customer.address && <span>{customer.address}</span>}
              {createdBy && <span>{t("detail.executedBy")}: {createdBy}</span>}
            </div>
          </div>
          {canMakePayments && (
            <>
              <button type="button" className="panel-btn panel-btn-sm" onClick={() => setChargeOpen(true)}>
                {t("detail.writeCharge")}
              </button>
              <button
                type="button"
                className="panel-btn panel-btn-sm panel-btn-primary"
                onClick={() => setPayOpen(true)}
              >
                {t("detail.receivePayment")}
              </button>
            </>
          )}
          <StatusBadge status={customer.isActive ? "active" : "suspended"}>
            {customer.isActive ? t("detail.active") : t("detail.suspended")}
          </StatusBadge>
        </div>
        <div className="owner-hero-stats">
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("detail.openDebt")}</span>
            <strong className={totalOpen > 0.005 ? "owner-balance-tag-debt" : ""}>{fmt.money(totalOpen)}</strong>
          </div>
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("detail.advance")}</span>
            <strong className={(balance?.advance ?? 0) > 0.005 ? "owner-balance-tag-credit" : ""}>
              {fmt.money(balance?.advance ?? 0)}
            </strong>
          </div>
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("detail.overdue")}</span>
            <strong className={totalOverdue > 0.005 ? "owner-balance-tag-debt" : ""}>
              {fmt.money(totalOverdue)}
            </strong>
          </div>
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("detail.lastPayment")}</span>
            <strong>{fmt.dateTime(lastPayment)}</strong>
          </div>
        </div>
      </div>

      <section className="panel-card owner-section-card">
        <h4>
          <span className="panel-card-icon owner-section-icon">§</span>
          {t("detail.contractsTitle")}
        </h4>
        {contracts.length === 0 ? (
          <p className="panel-page-lead">{t("detail.noContracts")}</p>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("detail.contractColumns.number")}</th>
                  <th>{t("detail.contractColumns.term")}</th>
                  <th>{t("detail.contractColumns.status")}</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((c) => {
                  const status = contractStatusFromOrdinal(c.status);
                  return (
                    <tr key={c.id}>
                      <td>
                        <Link className="owner-link" href={`/panel/contracts/${c.id}`}>
                          {c.number}
                        </Link>
                      </td>
                      <td>
                        {fmt.date(c.startDate)} — {fmt.date(c.endDate)}
                      </td>
                      <td>
                        <span
                          className={`panel-role-tag${status === "Active" && !c.isExpired ? "" : " panel-role-tag-inactive"}`}
                        >
                          {contractStatusLabel(status)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel-card owner-section-card">
        <h4>
          <span className="panel-card-icon owner-section-icon">₼</span>
          {t("detail.debtsTitle")}
        </h4>
        {sortedCharges.length === 0 ? (
          <p className="panel-page-lead">{t("detail.noDebts")}</p>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("detail.debtColumns.description")}</th>
                  <th>{t("detail.debtColumns.period")}</th>
                  <th>{t("detail.debtColumns.amount")}</th>
                  <th>{t("detail.debtColumns.paid")}</th>
                  <th>{t("detail.debtColumns.outstanding")}</th>
                  <th>{t("detail.debtColumns.status")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {sortedCharges.map((c) => {
                  const status = vendorChargeStatusFromOrdinal(c.status);
                  const open = status === "Unpaid" || status === "PartiallyPaid";
                  return (
                    <tr key={c.id}>
                      <td>
                        {c.description}
                        {c.isOverdue && c.dueDate && (
                          <span className="vendor-cell-sub vendor-value-danger">
                            {t("detail.overdueNote", { date: fmt.date(c.dueDate) })}
                          </span>
                        )}
                      </td>
                      <td>{c.period ?? "—"}</td>
                      <td>{fmt.quantity(c.amount)}</td>
                      <td className={c.paidAmount > 0.005 ? "owner-balance-tag-credit" : undefined}>
                        {fmt.quantity(c.paidAmount)}
                      </td>
                      <td className={c.outstandingAmount > 0.005 ? "owner-balance-tag-debt" : undefined}>
                        {fmt.quantity(c.outstandingAmount)}
                      </td>
                      <td>
                        <span className={`vendor-status vendor-status-${status.toLowerCase()}`}>
                          {chargeStatusLabel(status)}
                        </span>
                      </td>
                      <td>
                        {canManage && open && (
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            disabled={workingId === c.id}
                            onClick={() => handleCancel(c)}
                          >
                            {t("detail.cancel")}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <PaymentsTable accessToken={accessToken} payments={payments} title={t("detail.paymentsTitle")} />

      {chargeOpen && (
        <CreateChargeModal
          customerId={customer.id}
          onClose={() => setChargeOpen(false)}
          onSaved={() => {
            setChargeOpen(false);
            reload();
          }}
        />
      )}
      {payOpen && (
        <ReceivePaymentModal
          customer={{ id: customer.id, name: customer.name, outstanding: totalOpen }}
          onClose={() => setPayOpen(false)}
          onSaved={() => {
            setPayOpen(false);
            reload();
          }}
        />
      )}
    </div>
  );
}
