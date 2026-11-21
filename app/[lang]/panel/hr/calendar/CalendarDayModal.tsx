"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  createCalendarDay,
  toDateInput,
  updateCalendarDay,
  type CalendarDay,
  type CalendarDayForm,
} from "../../../lib/api/hr";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import { useErrorMessages } from "../../shared/errors";
import { SchedulePicker, TypePicker } from "./CalPickers";
import type { EditTarget } from "./teqvimHelpers";

export function CalendarDayModal({
  accessToken,
  target,
  year,
  defaultSchedule,
  onClose,
  onDelete,
  onSaved,
}: {
  accessToken: string;
  target: EditTarget;
  year: number;
  defaultSchedule: string;
  onClose: () => void;
  onDelete: (day: CalendarDay) => void;
  onSaved: () => void;
}) {
  const t = useTranslations("panel.hr.calendar");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const day = target.day;
  const [form, setForm] = useState<CalendarDayForm>({
    name: day?.name ?? "",
    date: day ? toDateInput(day.date) : target.date ?? `${year}-01-01`,
    dayType: day?.dayType ?? 1,
    reason: day?.reason ?? "",
    applicableWorkingDays: day?.applicableWorkingDays ? String(day.applicableWorkingDays) : defaultSchedule,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (day) await updateCalendarDay(accessToken, day.id, form);
      else await createCalendarDay(accessToken, form);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={day ? t("editDayTitle") : t("newDayTitle")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <span className="cal-label">{t("dayType")}</span>
          <TypePicker value={form.dayType} onChange={(v) => setForm({ ...form, dayType: v })} />
        </div>
        <div className="cal-form-2">
          <div className="form-field">
            <label htmlFor="cd-date">{tc("date")}</label>
            <DateInput id="cd-date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="form-field">
            <label htmlFor="cd-name">{tc("name")}</label>
            <input
              id="cd-name"
              required
              placeholder={t("namePlaceholder")}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
        </div>
        <div className="form-field">
          <span className="cal-label">{t("appliesTo")}</span>
          <SchedulePicker value={form.applicableWorkingDays} onChange={(v) => setForm({ ...form, applicableWorkingDays: v })} />
        </div>
        <div className="form-field">
          <label htmlFor="cd-reason">{t("reasonOptional")}</label>
          <input id="cd-reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="cal-modal-foot">
          {day && (
            <button type="button" className="panel-btn panel-btn-danger left" onClick={() => onDelete(day)}>
              {tc("delete")}
            </button>
          )}
          <button type="button" className="panel-btn" onClick={onClose}>
            {tc("cancel")}
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
            {saving ? tc("saving") : tc("save")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
