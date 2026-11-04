"use client";

import { useEffect, useState } from "react";
import { getWorkSchedule, setWorkSchedule, type WorkSchedule } from "../../../../lib/api/hr";
import { formatDate, hrErrorMessage } from "../../shared";

const DAYS: { key: keyof Omit<WorkSchedule, "id" | "effectiveFrom">; label: string }[] = [
  { key: "monday", label: "Bazar ertəsi" },
  { key: "tuesday", label: "Çərşənbə axşamı" },
  { key: "wednesday", label: "Çərşənbə" },
  { key: "thursday", label: "Cümə axşamı" },
  { key: "friday", label: "Cümə" },
  { key: "saturday", label: "Şənbə" },
  { key: "sunday", label: "Bazar" },
];

const SCHEDULE_PRESETS: { label: string; hours: Record<string, string> }[] = [
  { label: "5 günlük · 8 saat", hours: { monday: "8", tuesday: "8", wednesday: "8", thursday: "8", friday: "8", saturday: "", sunday: "" } },
  { label: "6 günlük · 8 saat", hours: { monday: "8", tuesday: "8", wednesday: "8", thursday: "8", friday: "8", saturday: "8", sunday: "" } },
  { label: "Yarım ştat · 4 saat", hours: { monday: "4", tuesday: "4", wednesday: "4", thursday: "4", friday: "4", saturday: "", sunday: "" } },
];

export function ScheduleTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
  const [hours, setHours] = useState<Record<string, string> | null>(null);
  const [effectiveFrom, setEffectiveFrom] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getWorkSchedule(accessToken, employeeId)
      .then((s) => {
        setEffectiveFrom(s.effectiveFrom);
        setHours(Object.fromEntries(DAYS.map((d) => [d.key, s[d.key] === null ? "" : String(s[d.key])])));
      })
      .catch((err) => setError(hrErrorMessage(err)));
  }, [accessToken, employeeId]);

  function update(next: Record<string, string>) {
    setHours(next);
    setSaved(false);
  }

  async function handleSave() {
    if (!hours) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await setWorkSchedule(
        accessToken,
        employeeId,
        Object.fromEntries(DAYS.map((d) => [d.key, hours[d.key] === "" ? null : Number(hours[d.key])])) as Omit<
          WorkSchedule,
          "id" | "effectiveFrom"
        >,
      );
      setSaved(true);
    } catch (err) {
      setError(hrErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!hours) return error ? <p className="form-error">{error}</p> : <p className="panel-page-lead">Yüklənir…</p>;

  const workDays = DAYS.filter((d) => hours[d.key] !== "").length;
  const totalHours = DAYS.reduce((sum, d) => sum + (hours[d.key] === "" ? 0 : Number(hours[d.key]) || 0), 0);

  return (
    <section className="hr-section">
      <h3 className="hr-section-title">Həftəlik iş qrafiki</h3>
      <p className="hr-note">
        Hər gün üçün iş saatını təyin edin, istirahət günlərini söndürün. Yeni qrafik saxlandığı gündən qüvvəyə minir,
        tabel isə işçinin qrafikinə görə hesablanır
        {effectiveFrom ? ` (cari qrafik ${formatDate(effectiveFrom)} tarixindən).` : "."}
      </p>

      <div className="hr-presets">
        <span className="hr-kv-label">Hazır şablon</span>
        {SCHEDULE_PRESETS.map((p) => (
          <button key={p.label} type="button" className="panel-btn panel-btn-sm" onClick={() => update({ ...p.hours })}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="hr-days">
        {DAYS.map((d) => {
          const on = hours[d.key] !== "";
          return (
            <div key={d.key} className={`hr-day ${on ? "" : "hr-day-off"}`}>
              <div className="hr-day-head">
                <strong>{d.label}</strong>
                <label className="hr-switch" title={on ? "İş günü" : "İstirahət"}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) => update({ ...hours, [d.key]: e.target.checked ? "8" : "" })}
                  />
                  <span />
                </label>
              </div>
              {on ? (
                <div className="hr-day-hours">
                  <input
                    type="number"
                    min={0.5}
                    max={24}
                    step="0.5"
                    aria-label={`${d.label} iş saatı`}
                    value={hours[d.key]}
                    onChange={(e) => update({ ...hours, [d.key]: e.target.value })}
                  />
                  <span>saat</span>
                </div>
              ) : (
                <div className="hr-day-rest">İstirahət</div>
              )}
            </div>
          );
        })}
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="hr-schedule-foot">
        <div className="hr-profile-stats">
          <div className="hr-stat">
            <strong>{workDays}</strong>
            <span>İş günü</span>
          </div>
          <div className="hr-stat">
            <strong>{totalHours}</strong>
            <span>Həftəlik saat</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {saved && <span className="hr-note" style={{ margin: 0 }}>Qrafik saxlanıldı ✓</span>}
          <button type="button" className="panel-btn panel-btn-primary" disabled={saving} onClick={handleSave}>
            {saving ? "Saxlanılır…" : "Qrafiki yadda saxla"}
          </button>
        </div>
      </div>
    </section>
  );
}
