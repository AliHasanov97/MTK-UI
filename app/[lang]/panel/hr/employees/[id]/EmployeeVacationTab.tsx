"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  getAllVacationBalances,
  recalculateVacationBalance,
  type VacationBalance,
} from "../../../../lib/api/hr";
import { usePanelFormat } from "../../../shared/format";
import { useErrorMessages } from "../../../shared/errors";
import "./vacation-balance.css";

export function VacationBalanceTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
  const t = useTranslations("panel.hr.employees.vacation");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [balances, setBalances] = useState<VacationBalance[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recalculating, setRecalculating] = useState(false);
  const [recalculated, setRecalculated] = useState(false);

  useEffect(() => {
    getAllVacationBalances(accessToken, employeeId)
      .then(async (list) => {
        // Əgər balans yoxdursa, avtomatik yarat
        if (list.length === 0) {
          setRecalculating(true);
          try {
            await recalculateVacationBalance(accessToken, employeeId);
            const updatedBalances = await getAllVacationBalances(accessToken, employeeId);
            setBalances(updatedBalances);
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setRecalculating(false);
          }
        } else {
          setBalances(list);
        }
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, employeeId, errorMessage]);

  async function handleRecalculate() {
    setRecalculating(true);
    setError(null);
    setRecalculated(false);
    try {
      await recalculateVacationBalance(accessToken, employeeId);
      // Reload all balances after recalculation
      const updatedBalances = await getAllVacationBalances(accessToken, employeeId);
      setBalances(updatedBalances);
      setRecalculated(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setRecalculating(false);
    }
  }

  if (error) return <p className="form-error">{error}</p>;
  if (!balances) return <p className="panel-page-lead">{tc("loading")}</p>;

  if (balances.length === 0) {
    return (
      <section className="hr-section">
        <h3 className="hr-section-title">{t("title")}</h3>
        <div className="hr-empty">
          <strong>{t("emptyTitle")}</strong>
          <span>{t("emptyText")}</span>
        </div>
      </section>
    );
  }

  // ÜMUMİ VƏZIYYƏT - bütün iş illərindən cəmi
  const totalStats = {
    totalDays: balances.reduce((sum, b) => sum + b.totalEntitledDays, 0),
    usedDays: balances.reduce((sum, b) => sum + b.usedDays, 0),
    compensatedDays: balances.reduce((sum, b) => sum + b.compensatedDays, 0),
    remainingDays: balances.reduce((sum, b) => sum + b.remainingDays, 0),
  };

  return (
    <section className="hr-section vb">
      <h3 className="hr-section-title">
        {t("title")}
        <button
          type="button"
          className="panel-btn panel-btn-sm hr-section-edit"
          disabled={recalculating}
          onClick={handleRecalculate}
        >
          {recalculating ? t("recalculating") : t("recalculate")}
        </button>
      </h3>
      {recalculated && <p className="hr-note vb-ok">{t("recalculated")}</p>}

      {/* ÜMUMİ VƏZİYYƏT */}
      <div className="vb-summary">
        <div className="vb-summary-head">
          <h4 className="vb-title">{t("summaryTitle")}</h4>
          <span className="vb-sub">{t("workYears", { count: balances.length })}</span>
        </div>
        <div className="hr-profile-stats">
          <div className="hr-stat">
            <strong className="vb-num-total">{totalStats.totalDays}</strong>
            <span>{t("totals.entitled")}</span>
          </div>
          <div className="hr-stat">
            <strong className="vb-num-used">{totalStats.usedDays}</strong>
            <span>{t("totals.used")}</span>
          </div>
          <div className="hr-stat">
            <strong className="vb-num-comp">{totalStats.compensatedDays}</strong>
            <span>{t("totals.compensated")}</span>
          </div>
          <div className="hr-stat">
            <strong className={totalStats.remainingDays > 0 ? "vb-num-left" : "vb-num-zero"}>
              {totalStats.remainingDays}
            </strong>
            <span>{t("totals.remaining")}</span>
          </div>
        </div>
      </div>

      {/* HƏR İŞ İLİNİN VƏZİYYƏTİ */}
      <div>
        <h4 className="vb-title">{t("byYears", { count: balances.length })}</h4>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("columns.workYear")}</th>
                <th>{t("columns.base")}</th>
                <th>{t("columns.experience")}</th>
                <th>{t("columns.karabakh")}</th>
                <th>{t("columns.child")}</th>
                <th>{t("columns.disabled")}</th>
                <th className="vb-total">{t("columns.yearTotal")}</th>
                <th>{t("columns.used")}</th>
                <th>{t("columns.comp")}</th>
                <th className="vb-left">{t("columns.remaining")}</th>
              </tr>
            </thead>
            <tbody>
              {[...balances].reverse().map((balance, idx) => {
                const now = new Date();
                const start = new Date(balance.workYearStart);
                const end = new Date(balance.workYearEnd);
                const isCurrent = now >= start && now <= end;
                const bonus = (days: number) => (days > 0 ? "vb-bonus" : "vb-dim");

                return (
                  <tr key={idx} className={isCurrent ? "vb-current" : undefined}>
                    <td>
                      {isCurrent && <span className="vb-dot">●</span>}
                      {fmt.date(balance.workYearStart)} – {fmt.date(balance.workYearEnd)}
                    </td>
                    <td>{balance.baseEntitledDays}</td>
                    <td className={bonus(balance.experienceBonusDays)}>{balance.experienceBonusDays || "—"}</td>
                    <td className={bonus(balance.karabakhWorkerDays)}>{balance.karabakhWorkerDays || "—"}</td>
                    <td className={bonus(balance.childrenUnder14Days)}>{balance.childrenUnder14Days || "—"}</td>
                    <td className={bonus(balance.disabledChildDays)}>{balance.disabledChildDays || "—"}</td>
                    <td className="vb-total">{balance.totalEntitledDays}</td>
                    <td className="vb-used">{balance.usedDays || "—"}</td>
                    <td className="vb-comp">{balance.compensatedDays || "—"}</td>
                    <td className={`vb-left ${balance.remainingDays > 0 ? "vb-has" : "vb-zero"}`}>{balance.remainingDays}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="hr-note" style={{ marginTop: 16 }}>
        {t("note")}
      </p>
    </section>
  );
}
