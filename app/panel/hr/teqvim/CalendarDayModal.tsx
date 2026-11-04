"use client";

import { useState } from "react";
import {
  createCalendarDay,
  toDateInput,
  updateCalendarDay,
  type CalendarDay,
  type CalendarDayForm,
} from "../../../lib/api/hr";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import { hrErrorMessage } from "../shared";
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
      setError(hrErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={day ? "Təqvim gününü redaktə et" : "Yeni təqvim günü"} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <span className="cal-label">Gün növü</span>
          <TypePicker value={form.dayType} onChange={(v) => setForm({ ...form, dayType: v })} />
        </div>
        <div className="cal-form-2">
          <div className="form-field">
            <label htmlFor="cd-date">Tarix</label>
            <DateInput id="cd-date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="form-field">
            <label htmlFor="cd-name">Ad</label>
            <input
              id="cd-name"
              required
              placeholder="Məs. Novruz bayramı"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
        </div>
        <div className="form-field">
          <span className="cal-label">Hansı iş qrafikinə tətbiq olunur</span>
          <SchedulePicker value={form.applicableWorkingDays} onChange={(v) => setForm({ ...form, applicableWorkingDays: v })} />
        </div>
        <div className="form-field">
          <label htmlFor="cd-reason">Səbəb (ixtiyari)</label>
          <input id="cd-reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="cal-modal-foot">
          {day && (
            <button type="button" className="panel-btn panel-btn-danger left" onClick={() => onDelete(day)}>
              Sil
            </button>
          )}
          <button type="button" className="panel-btn" onClick={onClose}>
            Ləğv et
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={saving}>
            {saving ? "Saxlanılır…" : "Yadda saxla"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
