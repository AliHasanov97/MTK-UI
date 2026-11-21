"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getWorkSchedule, setWorkSchedule, type WorkSchedule } from "../../../../lib/api/hr";
import { usePanelFormat } from "../../../shared/format";
import { useErrorMessages } from "../../../shared/errors";

const DAY_KEYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
type DayKey = (typeof DAY_KEYS)[number];

const PRESET_HOURS: Record<string, Record<string, string>> = {
  fiveDays: { monday: "8", tuesday: "8", wednesday: "8", thursday: "8", friday: "8", saturday: "", sunday: "" },
  sixDays: { monday: "8", tuesday: "8", wednesday: "8", thursday: "8", friday: "8", saturday: "8", sunday: "" },
  partTime: { monday: "4", tuesday: "4", wednesday: "4", thursday: "4", friday: "4", saturday: "", sunday: "" },
};

const PRESETS = ["fiveDays", "sixDays", "partTime"] as const;

export function ScheduleTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
  const t = useTranslations("panel.hr.employees.schedule");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [hours, setHours] = useState<Record<string, string> | null>(null);
  const [effectiveFrom, setEffectiveFrom] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getWorkSchedule(accessToken, employeeId)
      .then((s) => {
        setEffectiveFrom(s.effectiveFrom);
        setHours(
          Object.fromEntries(
            DAY_KEYS.map((key) => [key, s[key as keyof Omit<WorkSchedule, "id" | "effectiveFrom">] === null ? "" : String(s[key as keyof Omit<WorkSchedule, "id" | "effectiveFrom">])]),
          ),
        );
      })
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, employeeId, errorMessage]);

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
        Object.fromEntries(DAY_KEYS.map((key) => [key, hours[key] === "" ? null : Number(hours[key])])) as Omit<
          WorkSchedule,
          "id" | "effectiveFrom"
        >,
      );
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!hours) return error ? <p className="form-error">{error}</p> : <p className="panel-page-lead">{tc("loading")}</p>;

  const workDays = DAY_KEYS.filter((key) => hours[key] !== "").length;
  const totalHours = DAY_KEYS.reduce((sum, key) => sum + (hours[key] === "" ? 0 : Number(hours[key]) || 0), 0);

  return (
    <section className="hr-section">
      <h3 className="hr-section-title">{t("title")}</h3>
      <p className="hr-note">
        {t("note")}
        {effectiveFrom ? t("currentScheduleFrom", { date: fmt.date(effectiveFrom) }) : "."}
      </p>

      <div className="hr-presets">
        <span className="hr-kv-label">{t("presetsLabel")}</span>
        {PRESETS.map((preset) => (
          <button key={preset} type="button" className="panel-btn panel-btn-sm" onClick={() => update({ ...PRESET_HOURS[preset] })}>
            {t(`presets.${preset}`)}
          </button>
        ))}
      </div>

      <div className="hr-days">
        {DAY_KEYS.map((key: DayKey) => {
          const on = hours[key] !== "";
          return (
            <div key={key} className={`hr-day ${on ? "" : "hr-day-off"}`}>
              <div className="hr-day-head">
                <strong>{t(`days.${key}`)}</strong>
                <label className="hr-switch" title={on ? t("workDay") : t("restDay")}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) => update({ ...hours, [key]: e.target.checked ? "8" : "" })}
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
                    aria-label={t("dayHoursAria", { day: t(`days.${key}`) })}
                    value={hours[key]}
                    onChange={(e) => update({ ...hours, [key]: e.target.value })}
                  />
                  <span>{t("hoursUnit")}</span>
                </div>
              ) : (
                <div className="hr-day-rest">{t("restDay")}</div>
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
            <span>{t("workDaysStat")}</span>
          </div>
          <div className="hr-stat">
            <strong>{totalHours}</strong>
            <span>{t("weeklyHoursStat")}</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {saved && <span className="hr-note" style={{ margin: 0 }}>{t("saved")}</span>}
          <button type="button" className="panel-btn panel-btn-primary" disabled={saving} onClick={handleSave}>
            {saving ? tc("saving") : t("save")}
          </button>
        </div>
      </div>
    </section>
  );
}
