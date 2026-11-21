"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  chargeStatusFromOrdinal,
  paymentMethodFromOrdinal,
  paymentStatusFromOrdinal,
  type ChargeResponse,
  type PaymentResponse,
} from "../../../lib/api/payments";
import { EntityLink, propertyHref } from "../../EntityLinks";
import { usePanelFormat } from "../format";
import { chargeStatusTagClass, paymentStatusTagClass, useChargeDescription } from "./helpers";
import { ChargeDetailModal, PaymentDetailModal } from "./modals";

/**
 * Every charge this owner/property was billed, each row showing its own
 * paid/remaining amount directly — no need to cross-reference a separate list to
 * see whether a given charge is settled. Click a row to open a modal with
 * exactly which payment(s) — and how much of each — paid it down.
 */
export function ChargesTable({
  accessToken,
  charges,
  title,
}: {
  accessToken: string;
  charges: ChargeResponse[];
  /** Apartment/garage pages show no separate PaymentsTable — a row's own detail modal
   *  already answers "which payment(s) cleared it", so this card speaks for both. */
  title?: string;
}) {
  const t = useTranslations("panel.sharedFinance");
  const fmt = usePanelFormat();
  const describeCharge = useChargeDescription();
  const [openCharge, setOpenCharge] = useState<ChargeResponse | null>(null);

  const statusLabel = (status: string) => (t.has(`status.${status}`) ? t(`status.${status}`) : status);

  const sorted = [...charges].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  // Only an owner-level view spanning several units needs the "Əmlak" column —
  // skip it entirely for a single-property page.
  const showPropertyColumn = charges.some((c) => c.apartmentId || c.garageId);

  return (
    <section className="panel-card owner-section-card">
      <h4>
        <span className="panel-card-icon owner-section-icon">₼</span>
        {title ?? t("charges.title")}
      </h4>
      {sorted.length === 0 ? (
        <p className="panel-page-lead">{t("charges.empty")}</p>
      ) : (
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                {showPropertyColumn && <th>{t("charges.colProperty")}</th>}
                <th>{t("charges.colDate")}</th>
                <th>{t("charges.colDescription")}</th>
                <th>{t("charges.colAmount")}</th>
                <th>{t("charges.colPaid")}</th>
                <th>{t("charges.colRemaining")}</th>
                <th>{t("charges.colStatus")}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((c) => {
                const remaining = c.amount - c.paidAmount;
                const status = chargeStatusFromOrdinal(c.status);
                return (
                  <tr key={c.id} className="data-table-row-clickable" onClick={() => setOpenCharge(c)}>
                    {showPropertyColumn && <td><EntityLink href={propertyHref(c)}>{c.propertyLabel}</EntityLink></td>}
                    <td>{fmt.dateTime(c.createdAt)}</td>
                    <td>{describeCharge(c)}</td>
                    <td>{fmt.money(c.amount)}</td>
                    <td className={c.paidAmount > 0.005 ? "owner-balance-tag-credit" : undefined}>
                      {fmt.money(c.paidAmount)}
                    </td>
                    <td className={remaining > 0.005 ? "owner-balance-tag-debt" : undefined}>
                      {fmt.money(remaining)}
                    </td>
                    <td>
                      <span className={`panel-role-tag ${chargeStatusTagClass(status)}`}>
                        {statusLabel(status)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {openCharge && (
        <ChargeDetailModal accessToken={accessToken} charge={openCharge} onClose={() => setOpenCharge(null)} />
      )}
    </section>
  );
}

/**
 * Every payment, newest first — one compact row each. Click a row to open a
 * modal with the full breakdown: exactly which charge(s) that payment's
 * amount paid for, and how much of each — directly answers "what did this
 * 100 AZN cover?" — plus any leftover portion sitting as an unapplied advance.
 */
export function PaymentsTable({
  accessToken,
  payments,
  title,
}: {
  accessToken: string;
  payments: PaymentResponse[];
  title?: string;
}) {
  const t = useTranslations("panel.sharedFinance");
  const fmt = usePanelFormat();
  const [openPayment, setOpenPayment] = useState<PaymentResponse | null>(null);
  const sorted = [...payments].sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  const methodLabel = (method: string) => (t.has(`method.${method}`) ? t(`method.${method}`) : method);
  const statusLabel = (status: string) => (t.has(`status.${status}`) ? t(`status.${status}`) : status);

  return (
    <section className="panel-card owner-section-card">
      <h4>
        <span className="panel-card-icon owner-section-icon">₼</span>
        {title ?? t("payments.title")}
      </h4>
      {sorted.length === 0 ? (
        <p className="panel-page-lead">{t("payments.empty")}</p>
      ) : (
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("payments.colDate")}</th>
                <th>{t("payments.colAmount")}</th>
                <th>{t("payments.colMethod")}</th>
                <th>{t("payments.colStatus")}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((p) => {
                const status = paymentStatusFromOrdinal(p.status);
                return (
                  <tr key={p.id} className="data-table-row-clickable" onClick={() => setOpenPayment(p)}>
                    <td>{fmt.dateTime(p.paymentDate)}</td>
                    <td>{fmt.money(p.amount)}</td>
                    <td>{methodLabel(paymentMethodFromOrdinal(p.paymentMethod))}</td>
                    <td>
                      <span className={`panel-role-tag ${paymentStatusTagClass(status)}`}>
                        {statusLabel(status)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {openPayment && (
        <PaymentDetailModal accessToken={accessToken} payment={openPayment} onClose={() => setOpenPayment(null)} />
      )}
    </section>
  );
}
