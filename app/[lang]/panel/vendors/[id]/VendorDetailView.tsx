"use client";

import { useCallback, useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useCanDoEverything, useCanPay } from "../../../lib/auth/roles";
import {
  getVendor,
  vendorTypeFromOrdinal,
  type VendorResponse,
} from "../../../lib/api/vendors";
import {
  cancelVendorCharge,
  createVendorPayment,
  getChargesByVendor,
  vendorChargeStatusFromOrdinal,
  type VendorChargeResponse,
} from "../../../lib/api/vendorCharges";
import { getPaymentsByVendor, type PaymentResponse } from "../../../lib/api/payments";
import { PaymentsTable, lastPaymentDate, useCreatedBy } from "../../shared/finance";
import { Modal } from "../../Modal";
import { useConfirm } from "../../../components/ConfirmDialog";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";
import { StatusBadge } from "../../shared/ui/StatusBadge";
import { TableActions } from "../../shared/ui/TableActions";

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function VendorDetailView({ vendorId }: { vendorId: string }) {
  const auth = useAuth();
  const t = useTranslations("panel.vendors");
  const tc = useTranslations("panel.common");
  const tStatus = useTranslations("panel.sharedDebts");
  const confirm = useConfirm();
  const errorMessage = useErrorMessages({ notFound: t("detail.notFound") });
  const fmt = usePanelFormat();
  const canMakePayments = useCanPay();
  const canManage = useCanDoEverything();
  const [vendor, setVendor] = useState<VendorResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [charges, setCharges] = useState<VendorChargeResponse[]>([]);
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [payOpen, setPayOpen] = useState(false);
  const [payCharge, setPayCharge] = useState<VendorChargeResponse | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const createdBy = useCreatedBy(auth.status === "authenticated" ? auth.accessToken : "", "Vendor", vendorId);

  const load = useCallback(() => {
    if (auth.status !== "authenticated") return;
    getVendor(auth.accessToken, vendorId)
      .then((res) => {
        setVendor(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, vendorId, errorMessage]);

  useEffect(() => {
    load();
  }, [load]);

  const loadFinance = useCallback(() => {
    if (auth.status !== "authenticated") return;
    Promise.all([getChargesByVendor(auth.accessToken, vendorId), getPaymentsByVendor(auth.accessToken, vendorId)])
      .then(([chargeList, paymentList]) => {
        setCharges(chargeList);
        setPayments(paymentList);
      })
      .catch(() => {
        // Surfaced via the empty tables; the page's primary error state is the vendor fetch above.
      });
  }, [auth, vendorId]);

  useEffect(() => {
    loadFinance();
  }, [loadFinance, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  if (!vendor) {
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
  const statusLabel = (value: string) => (tStatus.has(`status.${value}`) ? tStatus(`status.${value}`) : value);

  async function handleCancel(charge: VendorChargeResponse) {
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
      await cancelVendorCharge(accessToken, charge.id);
      reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  return (
    <div className="owner-dashboard">
      <Link className="owner-back-link" href="/panel/vendors">
        {t("detail.back")}
      </Link>

      <div className="owner-hero">
        <div className="owner-hero-top">
          <div className="owner-avatar">{initials(vendor.name)}</div>
          <div className="owner-hero-body">
            <h2>{vendor.name}</h2>
            <div className="owner-hero-meta">
              <span>{typeLabel(vendorTypeFromOrdinal(vendor.vendorType))}</span>
              {vendor.voen && <span>{t("detail.voen", { value: vendor.voen })}</span>}
              {vendor.director && <span>{vendor.director}</span>}
              {vendor.phone && <span>{vendor.phone}</span>}
              {vendor.email && <span>{vendor.email}</span>}
              {createdBy && <span>{t("detail.executedBy")}: {createdBy}</span>}
            </div>
          </div>
          {canMakePayments && (
            <button
              type="button"
              className="panel-btn panel-btn-sm panel-btn-primary"
              disabled={totalOpen <= 0.005}
              onClick={() => setPayOpen(true)}
            >
              {t("detail.pay")}
            </button>
          )}
          <StatusBadge status={vendor.isActive ? "active" : "suspended"}>
            {vendor.isActive ? t("detail.active") : t("detail.suspended")}
          </StatusBadge>
        </div>
        <div className="owner-hero-stats">
          <div className="owner-hero-stat">
            <span className="owner-stat-label">{t("detail.openDebt")}</span>
            <strong className={totalOpen > 0.005 ? "owner-balance-tag-debt" : ""}>{fmt.money(totalOpen)}</strong>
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
                  <th>{t("detail.columns.description")}</th>
                  <th>{t("detail.columns.period")}</th>
                  <th>{t("detail.columns.amount")}</th>
                  <th>{t("detail.columns.paid")}</th>
                  <th>{t("detail.columns.outstanding")}</th>
                  <th>{t("detail.columns.status")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {sortedCharges.map((c) => {
                  const status = vendorChargeStatusFromOrdinal(c.status);
                  const canPay = status === "Unpaid" || status === "PartiallyPaid";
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
                          {statusLabel(status)}
                        </span>
                      </td>
                      <td>
                        <TableActions>
                          {canMakePayments && canPay && (
                            <button
                              type="button"
                              className="panel-btn panel-btn-sm panel-btn-primary"
                              disabled={workingId === c.id}
                              onClick={() => setPayCharge(c)}
                            >
                              {t("detail.payRow")}
                            </button>
                          )}
                          {canManage && status !== "Paid" && status !== "Cancelled" && (
                            <button
                              type="button"
                              className="panel-btn panel-btn-sm panel-btn-danger"
                              disabled={workingId === c.id}
                              onClick={() => handleCancel(c)}
                            >
                              {t("detail.cancel")}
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

      <PaymentsTable accessToken={accessToken} payments={payments} />

      {payOpen && (
        <PayVendorModal
          vendorId={vendor.id}
          suggestedAmount={totalOpen}
          onClose={() => setPayOpen(false)}
          onSaved={() => {
            setPayOpen(false);
            reload();
          }}
        />
      )}
      {payCharge && (
        <PayVendorModal
          vendorId={vendor.id}
          description={payCharge.description ?? undefined}
          suggestedAmount={payCharge.outstandingAmount}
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

function PayVendorModal({
  vendorId,
  description,
  suggestedAmount,
  onClose,
  onSaved,
}: {
  vendorId: string;
  /** Set when paying one specific charge — shown as context in the modal. */
  description?: string;
  suggestedAmount: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.vendors");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const fmt = usePanelFormat();
  const [amount, setAmount] = useState(String(suggestedAmount.toFixed(2)));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (Number.isNaN(value) || value <= 0) {
      setError(t("payModal.positiveAmount"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createVendorPayment(accessToken, {
        vendorId,
        amount: value,
        paymentMethod: "Cash",
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("payModal.title")} onClose={onClose}>
      <p className="panel-page-lead">
        {description ? (
          <>
            {description} · {t("payModal.remaining")} <strong>{fmt.money(suggestedAmount)}</strong>
          </>
        ) : (
          <>
            {t("payModal.totalOpen")} <strong>{fmt.money(suggestedAmount)}</strong> {t("payModal.autoApply")}
          </>
        )}
      </p>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="vpay-amount">{t("payModal.amountLabel")}</label>
          <input
            id="vpay-amount"
            type="number"
            min={0.01}
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>
            {tc("cancel")}
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
            {saving ? t("payModal.submitting") : t("payModal.submit")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
