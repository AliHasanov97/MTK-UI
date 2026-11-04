"use client";

import { useEffect, useState } from "react";
import {
  getAllVacationBalances,
  recalculateVacationBalance,
  type VacationBalance,
} from "../../../../lib/api/hr";
import { formatDate, hrErrorMessage } from "../../shared";
import "./vacation-balance.css";

export function VacationBalanceTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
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
            setError(hrErrorMessage(err));
          } finally {
            setRecalculating(false);
          }
        } else {
          setBalances(list);
        }
        setError(null);
      })
      .catch((err) => setError(hrErrorMessage(err)));
  }, [accessToken, employeeId]);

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
      setError(hrErrorMessage(err));
    } finally {
      setRecalculating(false);
    }
  }

  if (error) return <p className="form-error">{error}</p>;
  if (!balances) return <p className="panel-page-lead">Yüklənir…</p>;

  if (balances.length === 0) {
    return (
      <section className="hr-section">
        <h3 className="hr-section-title">Məzuniyyət balansı</h3>
        <div className="hr-empty">
          <strong>Məzuniyyət balansı yoxdur</strong>
          <span>İşçi üçün hələ məzuniyyət balansı yaradılmayıb.</span>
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
        Məzuniyyət balansı
        <button
          type="button"
          className="panel-btn panel-btn-sm hr-section-edit"
          disabled={recalculating}
          onClick={handleRecalculate}
        >
          {recalculating ? "Hesablanır…" : "Yenidən hesabla"}
        </button>
      </h3>
      {recalculated && <p className="hr-note vb-ok">✓ Balans yenidən hesablandı</p>}

      {/* ÜMUMİ VƏZİYYƏT */}
      <div className="vb-summary">
        <div className="vb-summary-head">
          <h4 className="vb-title">Bütün illər üzrə cəmi</h4>
          <span className="vb-sub">{balances.length} iş ili</span>
        </div>
        <div className="hr-profile-stats">
          <div className="hr-stat">
            <strong className="vb-num-total">{totalStats.totalDays}</strong>
            <span>Ümumi hüquq</span>
          </div>
          <div className="hr-stat">
            <strong className="vb-num-used">{totalStats.usedDays}</strong>
            <span>İstifadə</span>
          </div>
          <div className="hr-stat">
            <strong className="vb-num-comp">{totalStats.compensatedDays}</strong>
            <span>Kompensasiya</span>
          </div>
          <div className="hr-stat">
            <strong className={totalStats.remainingDays > 0 ? "vb-num-left" : "vb-num-zero"}>
              {totalStats.remainingDays}
            </strong>
            <span>Qalıq</span>
          </div>
        </div>
      </div>

      {/* HƏR İŞ İLİNİN VƏZİYYƏTİ */}
      <div>
        <h4 className="vb-title">İş illəri üzrə ({balances.length} il)</h4>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>İş ili</th>
                <th>Əsas</th>
                <th>Staj</th>
                <th>Qarabağ</th>
                <th>Uşaq</th>
                <th>Əlil</th>
                <th className="vb-total">İl üzrə cəmi</th>
                <th>İstifadə</th>
                <th>Komp.</th>
                <th className="vb-left">Qalıq</th>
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
                      {formatDate(balance.workYearStart)} – {formatDate(balance.workYearEnd)}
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
        İşçinin məzuniyyət balansı işə başlama tarixinin ildönümünə əsasən hesablanır.
        İstifadə olunmayan günlər növbəti ilə keçir. Yaşıl nöqtə cari iş ilini göstərir.
      </p>
    </section>
  );
}
