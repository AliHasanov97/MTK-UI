"use client";

import { useLocale, useTranslations } from "next-intl";
import type { PayrollRunResponse } from "../../../lib/api/payments";
import { usePanelFormat } from "../../shared/format";
import { formatMonthYear } from "./payrollHelpers";

/** Gross / Net / işəgötürən xərci / işçi sayı kartları. */
export function PayrollStats({ run }: { run: PayrollRunResponse }) {
  const t = useTranslations("panel.finance.payroll");
  const fmt = usePanelFormat();
  const locale = useLocale();
  return (
    <div className="emek-stats">
      <div className="emek-stat emek-stat-gross">
        <span className="emek-stat-label">{t("stats.gross")}</span>
        <strong>{fmt.money(run.totalGross)}</strong>
        <span className="emek-stat-caption">{t("stats.grossCaption")}</span>
      </div>
      <div className="emek-stat emek-stat-net">
        <span className="emek-stat-label">{t("stats.net")}</span>
        <strong>{fmt.money(run.totalNet)}</strong>
        <span className="emek-stat-caption">{t("stats.netCaption")}</span>
      </div>
      <div className="emek-stat emek-stat-cost">
        <span className="emek-stat-label">{t("stats.cost")}</span>
        <strong>{fmt.money(run.totalEmployerCost)}</strong>
        <span className="emek-stat-caption">{t("stats.costCaption")}</span>
      </div>
      <div className="emek-stat emek-stat-count">
        <span className="emek-stat-label">{t("stats.count")}</span>
        <strong>{run.payslips.length}</strong>
        <span className="emek-stat-caption">
          {t("stats.countCaption", { period: formatMonthYear(run.year, run.month, locale) })}
        </span>
      </div>
    </div>
  );
}
