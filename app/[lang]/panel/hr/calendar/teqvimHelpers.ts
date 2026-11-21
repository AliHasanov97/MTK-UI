import type { CalendarDay } from "../../../lib/api/hr";

export const SCHEDULES = [{ value: 1 }, { value: 2 }];

export const SCHEDULE_CHOICES = [{ value: "" }, ...SCHEDULES.map((s) => ({ value: String(s.value) }))];

export const TYPE_INFO: Record<number, { cls: string }> = {
  1: { cls: "cal-holiday" },
  2: { cls: "cal-work" },
  3: { cls: "cal-off" },
};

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
