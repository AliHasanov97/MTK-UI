"use client";

import { useTranslations } from "next-intl";
import { usePanelFormat } from "../format";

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
  const t = useTranslations("panel.sharedDebts");
  const fmt = usePanelFormat();

  return (
    <section className="debt-summary-grid" aria-label={ariaLabel}>
      <article className="debt-summary-card debt-summary-open">
        <span className="debt-summary-label">{openLabel}</span>
        <strong>{fmt.money(openAmount)}</strong>
        <span>{t("summary.openCount", { count: openCount })}</span>
      </article>
      <article className="debt-summary-card debt-summary-overdue">
        <span className="debt-summary-label">{t("summary.overdueLabel")}</span>
        <strong>{fmt.money(overdueAmount)}</strong>
        <span>{t("summary.overdueCount", { count: overdueCount })}</span>
      </article>
      <article className="debt-summary-card debt-summary-paid">
        <span className="debt-summary-label">{paidLabel}</span>
        <strong>{fmt.money(paidAmount)}</strong>
        <span>{t("summary.allPeriods")}</span>
      </article>
    </section>
  );
}
