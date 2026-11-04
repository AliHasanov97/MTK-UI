"use client";

import { DateInput } from "../../../components/DateInput";
import { MONTHS } from "./payrollHelpers";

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
  const periodValue = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}`;

  return (
    <div className="emek-period-block">
      <div className="emek-period-nav">
        <button
          type="button"
          className="emek-period-arrow"
          onClick={() => onShiftMonth(-1)}
          aria-label="Əvvəlki ay"
          disabled={loading || calculating}
        >
          ‹
        </button>
        <DateInput mode="month"
          className="emek-period-input"
          aria-label="Dövr"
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
          aria-label="Növbəti ay"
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
          {calculating ? "Hesablanır..." : isCalculated ? "Hesablanıb" : isAllowedPeriod ? "Hesabla" : "Bağlıdır"}
        </button>
      </div>
      <p className="emek-period-note">
        Əmək haqqı ay bitdikdən sonra hesablanır — indi yalnız{" "}
        <strong>
          {MONTHS[allowedPeriod.month - 1]} {allowedPeriod.year}
        </strong>{" "}
        üçün yeni hesablama yaradıla bilər. Köhnə aylara baxmaq mümkündür.
      </p>
    </div>
  );
}
