"use client";

import { CALENDAR_DAY_TYPES } from "../../../lib/api/hr";
import { SCHEDULE_CHOICES, TYPE_INFO } from "./teqvimHelpers";

export function TypePicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="cal-types" role="radiogroup" aria-label="Gün növü">
      {CALENDAR_DAY_TYPES.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={`cal-type t${o.value} ${value === o.value ? "active" : ""}`}
          onClick={() => onChange(o.value)}
        >
          <strong>{TYPE_INFO[o.value]?.label ?? o.label}</strong>
          <small>{TYPE_INFO[o.value]?.hint}</small>
        </button>
      ))}
    </div>
  );
}

export function SchedulePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="cal-sched" role="radiogroup" aria-label="İş qrafiki">
      {SCHEDULE_CHOICES.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? "active" : ""}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
