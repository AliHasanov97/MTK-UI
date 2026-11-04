import type { CalendarDay } from "../../../lib/api/hr";

export const SCHEDULES = [
  { value: 1, label: "5 günlük" },
  { value: 2, label: "6 günlük" },
];

export const SCHEDULE_CHOICES = [{ value: "", label: "Hamıya" }, ...SCHEDULES.map((s) => ({ value: String(s.value), label: `Yalnız ${s.label}` }))];

export const TYPE_INFO: Record<number, { label: string; hint: string; cls: string }> = {
  1: { label: "Bayram", hint: "Bayram və ya hüzn günü — qeyri-iş günü", cls: "cal-holiday" },
  2: { label: "İş günü", hint: "İstirahət gününün əvəzinə işlənən gün", cls: "cal-work" },
  3: { label: "Qeyri-iş günü", hint: "Əlavə istirahət günü", cls: "cal-off" },
};

export const WEEKDAYS = ["B.e", "Ç.a", "Çər", "C.a", "Cüm", "Şən", "Baz"];
export const pad = (n: number) => String(n).padStart(2, "0");

export type EditTarget = { day: CalendarDay | null; date?: string };

export type BulkRow = { name: string; from: string; to: string; dayType: number };

export function expandRange(from: string, to: string): string[] {
  if (!from) return [];
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to || from}T00:00:00Z`);
  const out: string[] = [];
  for (let d = start; d <= end && out.length < 400; d = new Date(d.getTime() + 86400000)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}
