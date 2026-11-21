"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { generateChargesForPeriod, type GenerateChargesResult } from "../../lib/api/payments";
import { Modal } from "../Modal";
import { useErrorMessages } from "../shared/errors";

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

/**
 * Buraxılmış və ya natamam dövr üçün borcları əl ilə yaradır (adətən API dayandığı gün planlı iş işləməyəndə).
 * Əməliyyat təkrar basılsa belə zərərsizdir: yalnız hələ borcu olmayan mənzil/qaraj/xidmətlərə borc yaradır,
 * ləğv edilmiş borcun əmlakı üçün isə yenidən yaradır.
 */
export function GenerateChargesModal({
  accessToken,
  onClose,
  onDone,
}: {
  accessToken: string;
  onClose: () => void;
  /** Uğurlu icradan sonra siyahını yeniləmək üçün */
  onDone: () => void;
}) {
  const t = useTranslations("panel.debts");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages({ denied: t("generate.adminOnly"), parseJsonBody: true });
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateChargesResult | null>(null);

  const period = `${year}-${String(month).padStart(2, "0")}`;
  const periodLabel = `${t(`generate.months.${month}`)} ${year}`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      setResult(await generateChargesForPeriod(accessToken, period));
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const created = result ? result.residentChargesCreated + result.vendorChargesCreated : 0;
  const skippedNoRate = result ? result.apartmentsSkippedNoRate + result.garagesSkippedNoRate : 0;

  return (
    <Modal title={t("generate.title")} onClose={onClose}>
      {!result ? (
        <form onSubmit={handleSubmit}>
          <p className="hr-note" style={{ margin: "0 0 14px" }}>
            {t("generate.intro")}
          </p>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="gen-month">{t("generate.month")}</label>
              <select id="gen-month" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {MONTHS.map((value) => (
                  <option key={value} value={value}>
                    {t(`generate.months.${value}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="gen-year">{t("generate.year")}</label>
              <input
                id="gen-year"
                type="number"
                min={2000}
                max={2100}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              />
            </div>
          </div>

          {error && <p className="form-error">{error}</p>}
          <div className="form-actions">
            <button type="button" className="panel-btn" onClick={onClose}>
              {tc("cancel")}
            </button>
            <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
              {saving ? t("generate.creating") : t("generate.submit", { period: periodLabel })}
            </button>
          </div>
        </form>
      ) : (
        <div>
          <div className="cal-notice" role="status" style={{ marginBottom: 12 }}>
            <span>
              {t.rich("generate.createdNotice", {
                period: periodLabel,
                count: created,
                strong: (chunks) => <strong>{chunks}</strong>,
              })}
            </span>
          </div>

          <div className="hr-kv">
            <div className="hr-kv-item">
              <span className="hr-kv-label">{t("generate.residentCharges")}</span>
              <span className="hr-kv-value">{result.residentChargesCreated}</span>
            </div>
            <div className="hr-kv-item">
              <span className="hr-kv-label">{t("generate.vendorCharges")}</span>
              <span className="hr-kv-value">{result.vendorChargesCreated}</span>
            </div>
          </div>

          {created === 0 && skippedNoRate === 0 && (
            <p className="hr-note">{t("generate.nothingCreated")}</p>
          )}

          {skippedNoRate > 0 && (
            <p className="ledger-alert" role="alert">
              {result.garagesSkippedNoRate > 0
                ? t("generate.skippedNoRateWithGarages", {
                    apartments: result.apartmentsSkippedNoRate,
                    garages: result.garagesSkippedNoRate,
                  })
                : t("generate.skippedNoRate", { apartments: result.apartmentsSkippedNoRate })}
            </p>
          )}

          <div className="form-actions">
            <button type="button" className="panel-btn panel-btn-primary" onClick={onClose}>
              {tc("close")}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
