"use client";

import { useTranslations } from "next-intl";
import { CALENDAR_DAY_TYPES } from "../../../lib/api/hr";
import { SCHEDULE_CHOICES, TYPE_INFO } from "./teqvimHelpers";

export function TypePicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const t = useTranslations("panel.hr.calendar");
  return (
    <div className="cal-types" role="radiogroup" aria-label={t("dayTypeAria")}>
      {CALENDAR_DAY_TYPES.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={`cal-type t${o.value} ${value === o.value ? "active" : ""}`}
          onClick={() => onChange(o.value)}
        >
          <strong>
            {t.has(`dayTypes.${o.value}.label`) ? t(`dayTypes.${o.value}.label`) : o.label}
          </strong>
          <small>{t.has(`dayTypes.${o.value}.hint`) ? t(`dayTypes.${o.value}.hint`) : ""}</small>
        </button>
      ))}
    </div>
  );
}

export function SchedulePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useTranslations("panel.hr.calendar");
  return (
    <div className="cal-sched" role="radiogroup" aria-label={t("scheduleAria")}>
      {SCHEDULE_CHOICES.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? "active" : ""}
          onClick={() => onChange(o.value)}
        >
          {o.value === "" ? t("scheduleAll") : t("scheduleOnly", { days: o.value })}
        </button>
      ))}
    </div>
  );
}
