"use client";

import { useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  type ChargeResponse,
  type PaymentResponse,
  rateTypeFromOrdinal,
} from "../../../lib/api/payments";
import { usePanelFormat, formatMoney } from "../format";

const capitalize = (text: string) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text);

/**
 * "2026-09" -> "Sentyabr 2026" / "Сентябрь 2026". Falls through unchanged for
 * anything else (e.g. a manual charge's own period tag).
 */
export function formatPeriod(period: string | null, locale = "az"): string {
  if (!period) return "—";
  const m = /^(\d{4})-(\d{2})$/.exec(period);
  if (!m) return period;
  const month = Number(m[2]);
  if (month < 1 || month > 12) return period;
  const label = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(m[1]), month - 1, 1)));
  // AZ ay adları böyük hərflə yazılır; RU-da Intl çıxışı cümlə daxilində işlədilir.
  return locale.startsWith("az") ? capitalize(label) : label;
}

/** Komponentlər üçün cari dilə bağlanmış dövr formatı. */
export function useFormatPeriod() {
  const locale = useLocale();
  return useCallback((period: string | null) => formatPeriod(period, locale), [locale]);
}

/**
 * Spells out exactly how a charge's Amount was calculated, from the RateAmount/
 * RateType/AreaSquareMeters snapshot taken when it was created — so "46.87 ₼"
 * never has to be taken on faith. Mətn cari dildədir (`panel.sharedFinance.charge.*`).
 */
type ChargeDescriptionTranslator = ReturnType<typeof useTranslations<"panel.sharedFinance">>;
type ChargeDescriptionFormat = Pick<ReturnType<typeof usePanelFormat>, "money" | "quantity">;

/** Tərcüməçi və format obyekti qəbul edən təmiz variant (hook-suz). */
export function chargeDescription(
  c: ChargeResponse,
  locale: string,
  t: ChargeDescriptionTranslator,
  fmt: ChargeDescriptionFormat,
): string {
  const rateType = c.rateType != null ? rateTypeFromOrdinal(c.rateType) : null;
  const periodLabel = formatPeriod(c.period, locale);

  if (rateType === "PerSquareMeter" && c.areaSquareMeters != null && c.rateAmount != null) {
    return t("charge.perSquareMeter", {
      period: periodLabel,
      area: fmt.quantity(c.areaSquareMeters),
      rate: fmt.money(c.rateAmount),
    });
  }
  if (rateType === "FixedGarage" && c.rateAmount != null) {
    return t("charge.fixedGarage", {
      period: periodLabel,
      amount: fmt.money(c.rateAmount),
    });
  }
  // Manual (one-off) charges already carry a human-written reason.
  return c.description ?? t("charge.fallback", { period: periodLabel });
}

export function useChargeDescription() {
  const t = useTranslations("panel.sharedFinance");
  const locale = useLocale();
  const fmt = usePanelFormat();

  return useCallback(
    (c: ChargeResponse): string => chargeDescription(c, locale, t, fmt),
    [t, locale, fmt],
  );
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

export function formatSigned(amount: number, locale = "az") {
  if (Math.abs(amount) < 0.005) return formatMoney(0, locale);
  return `${amount > 0 ? "+" : "-"}${formatMoney(Math.abs(amount), locale)}`;
}

export function BalanceTag({ balance }: { balance: number }) {
  const t = useTranslations("panel.sharedFinance");
  const fmt = usePanelFormat();
  if (balance < -0.005) return <span className="owner-balance-tag owner-balance-tag-debt">{t("balance.debt", { amount: fmt.money(Math.abs(balance)) })}</span>;
  if (balance > 0.005) return <span className="owner-balance-tag owner-balance-tag-credit">{t("balance.credit", { amount: fmt.money(balance) })}</span>;
  return <span className="owner-balance-tag owner-balance-tag-clear">{t("balance.settled")}</span>;
}
