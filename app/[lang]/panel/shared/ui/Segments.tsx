"use client";

import type { ReactNode } from "react";

export type SegmentOption<T extends string> = { value: T; label: ReactNode };

/**
 * `vendor-segments` seqment seçicisi. Əvvəl hər səhifədə eyni üç sətirlik
 * `<button className={x === v ? "active" : ""} aria-pressed={...}>` bloku
 * təkrarlanırdı (bax: KOMPONENTLESDIRME.md, Mərhələ 1b).
 *
 *   <Segments
 *     label="Bölmə"
 *     value={segment}
 *     onChange={setSegment}
 *     options={[{ value: "customers", label: "Müştərilər" }, { value: "debts", label: "Borclar" }]}
 *   />
 */
export function Segments<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  /** `aria-label` — ekran oxuyucuları üçün qrup adı. */
  label?: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly SegmentOption<T>[];
}) {
  return (
    <div className="vendor-segments" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? "active" : ""}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
