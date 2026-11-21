"use client";

import { useTranslations } from "next-intl";
import { toDateInput, type CalendarDay, type CalendarMonth } from "../../../lib/api/hr";
import { usePanelFormat } from "../../shared/format";
import { TYPE_INFO, pad } from "./teqvimHelpers";

export function MonthCard({
  year,
  month,
  schedule,
  onPick,
  onDelete,
}: {
  year: number;
  month: CalendarMonth;
  schedule: number;
  onPick: (date: string, day: CalendarDay | null) => void;
  onDelete: (day: CalendarDay) => void;
}) {
  const t = useTranslations("panel.hr.calendar");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const months = t.raw("months") as string[];
  const weekdays = t.raw("weekdays") as string[];
  const dayTypeLabel = (value: number) =>
    t.has(`dayTypes.${value}.label`) ? t(`dayTypes.${value}.label`) : String(value);

  const byDate = new Map(month.days.map((d) => [toDateInput(d.date), d]));
  const daysInMonth = new Date(year, month.month, 0).getDate();
  const offset = (new Date(year, month.month - 1, 1).getDay() + 6) % 7; // həftə bazar ertəsi başlayır
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <div className="cal-month">
      <div className="cal-month-head">
        <h4>{months[month.month - 1]}</h4>
        <span>
          {t.rich("monthSummary", {
            working: month.workingDays,
            nonWorking: month.nonWorkingDays,
            b: (chunks) => <b>{chunks}</b>,
          })}
        </span>
      </div>
      <div className="cal-days">
        {weekdays.map((w, i) => (
          <div key={w} className={`cal-wd ${i >= 5 ? "cal-we" : ""}`}>
            {w}
          </div>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <span key={`e${i}`} className="cal-day cal-empty" />;
          const key = `${year}-${pad(month.month)}-${pad(d)}`;
          const entry = byDate.get(key);
          const weekday = (offset + d - 1) % 7; // 5 = şənbə, 6 = bazar
          const weekend = weekday === 6 || (weekday === 5 && schedule === 1);
          const cls = entry ? TYPE_INFO[entry.dayType]?.cls ?? "" : weekend ? "cal-weekend" : "";
          return (
            <button
              key={key}
              type="button"
              className={`cal-day ${cls} ${key === todayKey ? "cal-today" : ""}`}
              title={entry ? t("entryTitle", { name: entry.name, type: dayTypeLabel(entry.dayType) }) : undefined}
              onClick={() => onPick(key, entry ?? null)}
            >
              {d}
            </button>
          );
        })}
      </div>
      <div className="cal-entries">
        {month.days.length === 0 && <span className="cal-none">{t("noEntries")}</span>}
        {month.days.map((d) => (
          <div key={d.id} className="cal-entry">
            <span className="cal-entry-date">{fmt.date(d.date).slice(0, 5)}</span>
            <span className="cal-entry-name" title={d.name}>
              {d.name}
            </span>
            <span className={`cal-tag ${TYPE_INFO[d.dayType]?.cls ?? ""}`}>{dayTypeLabel(d.dayType)}</span>
            {d.applicableWorkingDays && (
              <span className="cal-tag cal-sched">
                {t("scheduleDays", { days: d.applicableWorkingDays === 1 ? 5 : 6 })}
              </span>
            )}
            <button type="button" className="cal-icon-btn" aria-label={tc("edit")} onClick={() => onPick(toDateInput(d.date), d)}>
              ✎
            </button>
            <button type="button" className="cal-icon-btn danger" aria-label={tc("delete")} onClick={() => onDelete(d)}>
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
