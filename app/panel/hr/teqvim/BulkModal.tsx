"use client";

import { useState } from "react";
import { bulkCreateCalendarDays, CALENDAR_DAY_TYPES, type BulkCalendarDayItem } from "../../../lib/api/hr";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import { hrErrorMessage } from "../shared";
import { SchedulePicker } from "./CalPickers";
import { expandRange, TYPE_INFO, type BulkRow } from "./teqvimHelpers";

export function BulkModal({
  accessToken,
  year,
  onClose,
  onSaved,
}: {
  accessToken: string;
  year: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const emptyRow = (): BulkRow => ({ name: "", from: `${year}-01-01`, to: "", dayType: 1 });
  const [rows, setRows] = useState<BulkRow[]>([emptyRow()]);
  const [schedule, setSchedule] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = rows.reduce((n, r) => n + expandRange(r.from, r.to).length, 0);

  function patch(i: number, p: Partial<BulkRow>) {
    setRows(rows.map((r, idx) => (idx === i ? { ...r, ...p } : r)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rows.some((r) => r.to && r.to < r.from)) {
      setError("Bitmə tarixi başlanğıc tarixindən əvvəl ola bilməz");
      return;
    }
    const days: BulkCalendarDayItem[] = rows.flatMap((r) =>
      expandRange(r.from, r.to).map((date) => ({
        name: r.name,
        date,
        dayType: r.dayType,
        reason: "",
        applicableWorkingDays: schedule ? Number(schedule) : null,
      })),
    );
    setSaving(true);
    setError(null);
    try {
      const res = await bulkCreateCalendarDays(accessToken, days);
      const skipped = res.skippedDates.length;
      onSaved(`${res.createdCount} gün əlavə edildi${skipped ? `, ${skipped} gün artıq mövcud olduğu üçün atlandı` : ""}.`);
    } catch (err) {
      setError(hrErrorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title="Təqvim günlərini toplu əlavə et" wide onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <span className="cal-label">Hansı iş qrafikinə tətbiq olunur</span>
          <SchedulePicker value={schedule} onChange={setSchedule} />
        </div>

        <div className="cal-bulk-head">
          <span>Ad</span>
          <span>Başlanğıc</span>
          <span>Bitmə (boşdursa 1 gün)</span>
          <span>Növ</span>
          <span />
        </div>
        {rows.map((r, i) => (
          <div key={i} className="cal-bulk-row">
            <input
              required
              placeholder="Məs. Novruz bayramı"
              aria-label="Ad"
              value={r.name}
              onChange={(e) => patch(i, { name: e.target.value })}
            />
            <DateInput required aria-label="Başlanğıc" value={r.from} onChange={(e) => patch(i, { from: e.target.value })} />
            <DateInput aria-label="Bitmə" value={r.to} min={r.from} onChange={(e) => patch(i, { to: e.target.value })} />
            <select aria-label="Növ" value={r.dayType} onChange={(e) => patch(i, { dayType: Number(e.target.value) })}>
              {CALENDAR_DAY_TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {TYPE_INFO[o.value]?.label ?? o.label}
                </option>
              ))}
            </select>
            {rows.length > 1 ? (
              <button type="button" className="cal-icon-btn danger" aria-label="Sətri sil" onClick={() => setRows(rows.filter((_, idx) => idx !== i))}>
                ✕
              </button>
            ) : (
              <span />
            )}
          </div>
        ))}
        <button type="button" className="panel-btn panel-btn-sm" onClick={() => setRows([...rows, emptyRow()])}>
          + Sətir əlavə et
        </button>

        {error && <p className="form-error">{error}</p>}
        <div className="cal-modal-foot" style={{ marginTop: 18 }}>
          <span className="cal-bulk-sum">Cəmi {total} gün</span>
          <span style={{ marginRight: "auto", fontSize: 12, color: "var(--muted)" }}>Artıq mövcud tarixlər atlanır.</span>
          <button type="button" className="panel-btn" onClick={onClose}>
            Ləğv et
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={saving || total === 0}>
            {saving ? "Saxlanılır…" : "Əlavə et"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
