"use client";

import {
  type ChargeResponse,
  type PaymentResponse,
  rateTypeFromOrdinal,
} from "../../../lib/api/payments";

const AZ_MONTHS = [
  "Yanvar", "Fevral", "Mart", "Aprel", "May", "İyun",
  "İyul", "Avqust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr",
];

/** "2026-09" -> "Sentyabr 2026". Falls through unchanged for anything else (e.g. a manual charge's own period tag). */
export function formatPeriod(period: string | null): string {
  if (!period) return "—";
  const m = /^(\d{4})-(\d{2})$/.exec(period);
  if (!m) return period;
  const monthName = AZ_MONTHS[Number(m[2]) - 1];
  return monthName ? `${monthName} ${m[1]}` : period;
}


/**
 * Spells out exactly how a charge's Amount was calculated, from the RateAmount/
 * RateType/AreaSquareMeters snapshot taken when it was created — so "46.87 ₼"
 * never has to be taken on faith.
 */
export function chargeDescription(c: ChargeResponse): string {
  const rateType = c.rateType != null ? rateTypeFromOrdinal(c.rateType) : null;
  const periodLabel = formatPeriod(c.period);

  if (rateType === "PerSquareMeter" && c.areaSquareMeters != null && c.rateAmount != null) {
    return `Aylıq mənzil haqqı (${periodLabel}): ${c.areaSquareMeters.toFixed(2)} m² × ${c.rateAmount.toFixed(2)} ₼/m²`;
  }
  if (rateType === "FixedGarage" && c.rateAmount != null) {
    return `Aylıq qaraj haqqı (${periodLabel}): sabit ${c.rateAmount.toFixed(2)} ₼`;
  }
  // Manual (one-off) charges already carry a human-written reason.
  return c.description ?? `Haqq (${periodLabel})`;
}

/** Status says "what's going on" in words; the colour says "good/bad/in-between"
 *  at a glance without reading it — Paid/Completed green, Unpaid red,
 *  PartiallyPaid/Pending amber. Cancelled stays neutral: it's voided, not owed. */
export function chargeStatusTagClass(status: string): string {
  if (status === "Paid") return "panel-role-tag-good";
  if (status === "PartiallyPaid") return "panel-role-tag-warn";
  if (status === "Unpaid") return "panel-role-tag-bad";
  return "";
}

export function paymentStatusTagClass(status: string): string {
  return status === "Completed" ? "panel-role-tag-good" : "panel-role-tag-warn";
}

/** Sum of (paid - amount) across charges: negative = debt, positive = advance/credit.
 *  Only correct when every payment involved has fully settled into a charge — see
 *  getPropertyBalance/getOwnerBalance for the authoritative figure, which also
 *  accounts for a targeted payment's unapplied advance portion. */
export function balanceFromCharges(charges: ChargeResponse[]): number {
  return charges.reduce((sum, c) => sum + (c.paidAmount - c.amount), 0);
}

export function lastPaymentDate(payments: PaymentResponse[]): string | null {
  if (payments.length === 0) return null;
  return payments.reduce((latest, p) => (p.paymentDate > latest ? p.paymentDate : latest), payments[0].paymentDate);
}

export function formatSigned(amount: number) {
  if (Math.abs(amount) < 0.005) return "0 ₼";
  return `${amount > 0 ? "+" : "-"}${Math.abs(amount).toFixed(2)} ₼`;
}

export function BalanceTag({ balance }: { balance: number }) {
  if (balance < -0.005) return <span className="owner-balance-tag owner-balance-tag-debt">{Math.abs(balance).toFixed(2)} ₼ borc</span>;
  if (balance > 0.005) return <span className="owner-balance-tag owner-balance-tag-credit">{balance.toFixed(2)} ₼ avans</span>;
  return <span className="owner-balance-tag owner-balance-tag-clear">Hesablaşıb</span>;
}
