"use client";

import type { PayrollRunResponse } from "../../../lib/api/payments";
import { MONTHS, money } from "./payrollHelpers";

/** Gross / Net / işəgötürən xərci / işçi sayı kartları. */
export function PayrollStats({ run }: { run: PayrollRunResponse }) {
  return (
    <div className="emek-stats">
      <div className="emek-stat emek-stat-gross">
        <span className="emek-stat-label">Gross cəmi</span>
        <strong>{money(run.totalGross)}</strong>
        <span className="emek-stat-caption">Baza maaş + bonus + düzəlişlər</span>
      </div>
      <div className="emek-stat emek-stat-net">
        <span className="emek-stat-label">Net cəmi</span>
        <strong>{money(run.totalNet)}</strong>
        <span className="emek-stat-caption">Vergi və ayırmalardan sonra ödəniləcək</span>
      </div>
      <div className="emek-stat emek-stat-cost">
        <span className="emek-stat-label">İşəgötürən xərci</span>
        <strong>{money(run.totalEmployerCost)}</strong>
        <span className="emek-stat-caption">Net məbləğ + işəgötürən vergi və ayırmaları</span>
      </div>
      <div className="emek-stat emek-stat-count">
        <span className="emek-stat-label">İşçi sayı</span>
        <strong>{run.payslips.length}</strong>
        <span className="emek-stat-caption">
          {MONTHS[run.month - 1]} {run.year} dövrü
        </span>
      </div>
    </div>
  );
}
