"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { bulkCreateCalendarDays, CALENDAR_DAY_TYPES, type BulkCalendarDayItem } from "../../../lib/api/hr";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import { useErrorMessages } from "../../shared/errors";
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
  const t = useTranslations("panel.hr.calendar");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages({ parseJsonBody: true });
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
      setError(t("endBeforeStart"));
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
      onSaved(
        skipped
          ? t("bulkSavedSkipped", { created: res.createdCount, skipped })
          : t("bulkSaved", { created: res.createdCount }),
      );
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={t("bulkTitle")} wide onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <span className="cal-label">{t("appliesTo")}</span>
          <SchedulePicker value={schedule} onChange={setSchedule} />
        </div>

        <div className="cal-bulk-head">
          <span>{tc("name")}</span>
          <span>{t("start")}</span>
          <span>{t("endOptional")}</span>
          <span>{tc("type")}</span>
          <span />
        </div>
        {rows.map((r, i) => (
          <div key={i} className="cal-bulk-row">
            <input
              required
              placeholder={t("namePlaceholder")}
              aria-label={tc("name")}
              value={r.name}
              onChange={(e) => patch(i, { name: e.target.value })}
            />
            <DateInput required aria-label={t("start")} value={r.from} onChange={(e) => patch(i, { from: e.target.value })} />
            <DateInput aria-label={t("end")} value={r.to} min={r.from} onChange={(e) => patch(i, { to: e.target.value })} />
            <select aria-label={tc("type")} value={r.dayType} onChange={(e) => patch(i, { dayType: Number(e.target.value) })}>
              {CALENDAR_DAY_TYPES.map((o) => (
                <option key={o.value} value={o.value}>
                  {t.has(`dayTypes.${o.value}.label`) ? t(`dayTypes.${o.value}.label`) : o.label}
                </option>
              ))}
            </select>
            {rows.length > 1 ? (
              <button
                type="button"
                className="cal-icon-btn danger"
                aria-label={t("deleteRow")}
                onClick={() => setRows(rows.filter((_, idx) => idx !== i))}
              >
                ✕
              </button>
            ) : (
              <span />
            )}
          </div>
        ))}
        <button type="button" className="panel-btn panel-btn-sm" onClick={() => setRows([...rows, emptyRow()])}>
          + {t("addRow")}
        </button>

        {error && <p className="form-error">{error}</p>}
        <div className="cal-modal-foot" style={{ marginTop: 18 }}>
          <span className="cal-bulk-sum">{t("totalDays", { count: total })}</span>
          <span style={{ marginRight: "auto", fontSize: 12, color: "var(--muted)" }}>{t("skipNote")}</span>
          <button type="button" className="panel-btn" onClick={onClose}>
            {tc("cancel")}
          </button>
          <button type="submit" className="panel-btn panel-btn-primary" disabled={saving || total === 0}>
            {saving ? tc("saving") : tc("add")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
