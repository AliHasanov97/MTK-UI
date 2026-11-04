"use client";

import { formatMoney } from "../format";

/**
 * Borc səhifəsinin üç xülasə kartı (açıq borc, gecikmiş, ödənilmiş/daxil olub).
 * Müştəri və tədarükçü modullarında eyni markup təkrarlanırdı.
 */
export function DebtSummaryGrid({
  ariaLabel,
  openLabel,
  openAmount,
  openCount,
  overdueAmount,
  overdueCount,
  paidLabel,
  paidAmount,
}: {
  ariaLabel: string;
  openLabel: string;
  openAmount: number;
  openCount: number;
  overdueAmount: number;
  overdueCount: number;
  paidLabel: string;
  paidAmount: number;
}) {
  return (
    <section className="debt-summary-grid" aria-label={ariaLabel}>
      <article className="debt-summary-card debt-summary-open">
        <span className="debt-summary-label">{openLabel}</span>
        <strong>{formatMoney(openAmount)}</strong>
        <span>{openCount} ödənilməmiş haqq</span>
      </article>
      <article className="debt-summary-card debt-summary-overdue">
        <span className="debt-summary-label">Gecikmiş</span>
        <strong>{formatMoney(overdueAmount)}</strong>
        <span>{overdueCount} borcun son tarixi keçib</span>
      </article>
      <article className="debt-summary-card debt-summary-paid">
        <span className="debt-summary-label">{paidLabel}</span>
        <strong>{formatMoney(paidAmount)}</strong>
        <span>Bütün dövrlər üzrə</span>
      </article>
    </section>
  );
}
