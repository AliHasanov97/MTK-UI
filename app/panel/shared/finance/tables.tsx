"use client";

import { useState } from "react";
import { formatDateTime } from "../../../lib/format";
import {
  CHARGE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  chargeStatusFromOrdinal,
  paymentMethodFromOrdinal,
  paymentStatusFromOrdinal,
  type ChargeResponse,
  type PaymentResponse,
} from "../../../lib/api/payments";
import { EntityLink, propertyHref } from "../../EntityLinks";
import { chargeDescription, chargeStatusTagClass, paymentStatusTagClass } from "./helpers";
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
  title = "Haqqlar",
}: {
  accessToken: string;
  charges: ChargeResponse[];
  /** Apartment/garage pages show no separate PaymentsTable — a row's own detail modal
   *  already answers "which payment(s) cleared it", so this card speaks for both. */
  title?: string;
}) {
  const [openCharge, setOpenCharge] = useState<ChargeResponse | null>(null);

  const sorted = [...charges].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  // Only an owner-level view spanning several units needs the "Əmlak" column —
  // skip it entirely for a single-property page.
  const showPropertyColumn = charges.some((c) => c.apartmentId || c.garageId);

  return (
    <section className="panel-card owner-section-card">
      <h4>
        <span className="panel-card-icon owner-section-icon">₼</span>
        {title}
      </h4>
      {sorted.length === 0 ? (
        <p className="panel-page-lead">Hələ heç bir haqq yaranmayıb.</p>
      ) : (
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                {showPropertyColumn && <th>Əmlak</th>}
                <th>Hesablanma tarixi</th>
                <th>Təsvir</th>
                <th>Məbləğ (₼)</th>
                <th>Ödənilib (₼)</th>
                <th>Qalıq borc (₼)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((c) => {
                const remaining = c.amount - c.paidAmount;
                return (
                  <tr key={c.id} className="data-table-row-clickable" onClick={() => setOpenCharge(c)}>
                    {showPropertyColumn && <td><EntityLink href={propertyHref(c)}>{c.propertyLabel}</EntityLink></td>}
                    <td>{formatDateTime(c.createdAt)}</td>
                    <td>{chargeDescription(c)}</td>
                    <td>{c.amount.toFixed(2)}</td>
                    <td className={c.paidAmount > 0.005 ? "owner-balance-tag-credit" : undefined}>
                      {c.paidAmount.toFixed(2)}
                    </td>
                    <td className={remaining > 0.005 ? "owner-balance-tag-debt" : undefined}>
                      {remaining.toFixed(2)}
                    </td>
                    <td>
                      <span className={`panel-role-tag ${chargeStatusTagClass(chargeStatusFromOrdinal(c.status))}`}>
                        {CHARGE_STATUS_LABELS[chargeStatusFromOrdinal(c.status)]}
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
  title = "Ödənişlər",
}: {
  accessToken: string;
  payments: PaymentResponse[];
  title?: string;
}) {
  const [openPayment, setOpenPayment] = useState<PaymentResponse | null>(null);
  const sorted = [...payments].sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  return (
    <section className="panel-card owner-section-card">
      <h4>
        <span className="panel-card-icon owner-section-icon">₼</span>
        {title}
      </h4>
      {sorted.length === 0 ? (
        <p className="panel-page-lead">Hələ heç bir ödəniş edilməyib.</p>
      ) : (
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ödəniş tarixi</th>
                <th>Məbləğ (₼)</th>
                <th>Üsul</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((p) => {
                const status = paymentStatusFromOrdinal(p.status);
                return (
                  <tr key={p.id} className="data-table-row-clickable" onClick={() => setOpenPayment(p)}>
                    <td>{formatDateTime(p.paymentDate)}</td>
                    <td>{p.amount.toFixed(2)}</td>
                    <td>{PAYMENT_METHOD_LABELS[paymentMethodFromOrdinal(p.paymentMethod)]}</td>
                    <td>
                      <span className={`panel-role-tag ${paymentStatusTagClass(status)}`}>
                        {status === "Completed" ? "Tamamlanıb" : "Gözləyir"}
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
