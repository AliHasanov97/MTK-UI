"use client";

import { useLocale, useTranslations } from "next-intl";
import { DateInput } from "../../../components/DateInput";
import { formatMonthYear } from "./payrollHelpers";

/** Dövr naviqasiyası (‹ ay ›), "Hesabla" düyməsi və dövr qeydi. */
export function EmekPeriodPicker({
  allowedPeriod,
  selectedYear,
  selectedMonth,
  loading,
  calculating,
  isCalculated,
  isAllowedPeriod,
  onShiftMonth,
  onSelectPeriod,
  onCalculate,
}: {
  allowedPeriod: { year: number; month: number };
  selectedYear: number;
  selectedMonth: number;
  loading: boolean;
  calculating: boolean;
  isCalculated: boolean | null;
  isAllowedPeriod: boolean;
  onShiftMonth: (delta: number) => void;
  onSelectPeriod: (year: number, month: number) => void;
  onCalculate: () => void;
}) {
  const t = useTranslations("panel.finance.payroll");
  const locale = useLocale();
  const periodValue = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}`;
  const allowedLabel = formatMonthYear(allowedPeriod.year, allowedPeriod.month, locale);

  return (
    <div className="emek-period-block">
      <div className="emek-period-nav">
        <button
          type="button"
          className="emek-period-arrow"
          onClick={() => onShiftMonth(-1)}
          aria-label={t("previousMonth")}
          disabled={loading || calculating}
        >
          ‹
        </button>
        <DateInput mode="month"
          className="emek-period-input"
          aria-label={t("period")}
          value={periodValue}
          disabled={loading || calculating}
          onChange={(e) => {
            const [y, m] = e.target.value.split("-").map(Number);
            if (y && m) {
              onSelectPeriod(y, m);
            }
          }}
        />
        <button
          type="button"
          className="emek-period-arrow"
          onClick={() => onShiftMonth(1)}
          aria-label={t("nextMonth")}
          disabled={loading || calculating}
        >
          ›
        </button>
        <button
          type="button"
          className="panel-btn panel-btn-primary"
          onClick={onCalculate}
          disabled={loading || calculating || Boolean(isCalculated) || !isAllowedPeriod}
        >
          {calculating ? t("calculating") : isCalculated ? t("calculated") : isAllowedPeriod ? t("calculate") : t("locked")}
        </button>
      </div>
      <p className="emek-period-note">
        {t.rich("periodNote", {
          period: allowedLabel,
          strong: (chunks) => <strong>{chunks}</strong>,
        })}
      </p>
    </div>
  );
}
