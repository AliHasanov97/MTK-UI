import type { TransactionDirectionKey, TransactionDocumentType } from "../../lib/api/payments";

// Fetched unfiltered/unpaged from the API (large flat pull, sorted newest first) —
// the date range below is applied client-side. The generic QueryFilter mechanism
// doesn't reliably convert date strings server-side, so this sidesteps that
// entirely instead of shipping a range picker that silently does nothing.
export const FETCH_SIZE = 500;
export const PAGE_SIZE = 10;

// Ledger rows are written by the backend, never by hand: resident and vendor
// payments post income and expense entries respectively.
export type Row = {
  key: string;
  id: string;
  date: string;
  kind: "income" | "expense";
  direction: TransactionDirectionKey;
  category: string;
  note: string;
  amount: number; // signed: income positive, expense negative
  // Set only for a row auto-posted from a resident/vendor payment — see
  // TransactionResponse.sourcePaymentId.
  sourcePaymentId: string | null;
  sourcePurchaseId: string | null;
  documentType: TransactionDocumentType;
  referenceId: string;
};

export type MonthGroup = {
  key: string;
  label: string;
  rows: Row[];
  income: number;
  expense: number;
};

export type KindFilter = "all" | "income" | "expense";

// İşarəli məbləğ: "+1 234,56 ₼" / "−1 234,56 ₼". Pul formatı cari dilə görə
// `usePanelFormat().money` ilə ötürülür.
export function formatSigned(amount: number, money: (amount: number) => string) {
  if (Math.abs(amount) < 0.005) return money(0);
  return `${amount > 0 ? "+" : "−"}${money(Math.abs(amount))}`;
}

// Local calendar date (never toISOString(), which would shift the day in UTC+ zones).
export function toIsoDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function today() {
  return toIsoDate(new Date());
}

export function currentMonthRange() {
  const now = new Date();
  return {
    start: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    end: toIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

export function previousMonthRange() {
  const now = new Date();
  return {
    start: toIsoDate(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    end: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 0)),
  };
}

export function currentYearRange() {
  const now = new Date();
  return { start: toIsoDate(new Date(now.getFullYear(), 0, 1)), end: today() };
}

// Compared as real instants (epoch ms), not strings: .NET's default
// System.Text.Json DateTimeOffset serializer writes an explicit numeric offset
// ("...+00:00"), never JavaScript's "...Z" — lexicographic string comparison
// between the two ('+' sorts before '.') wrongly excludes same-day rows, which
// is exactly why a transaction dated today could vanish from "Bu ay" while still
// showing up under "Hamısı". The day a UTC timestamp belongs to is its UTC day.
export function rangeStartMs(date: string) {
  return new Date(`${date}T00:00:00.000Z`).getTime();
}

export function rangeEndMs(date: string) {
  return new Date(`${date}T23:59:59.999Z`).getTime();
}

/** "noyabr 2026" → "Noyabr 2026" (cari dilin uzun ay adı + il). */
export function monthLabel(key: string, locale = "az") {
  const [year, month] = key.split("-");
  const monthIndex = Number(month) - 1;
  if (!year || Number.isNaN(monthIndex) || monthIndex < 0 || monthIndex > 11) return key;

  const label = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(Number(year), monthIndex, 1)),
  );
  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
}

export function groupByMonth(rows: Row[], locale = "az"): MonthGroup[] {
  const groups = new Map<string, MonthGroup>();

  for (const row of rows) {
    const key = row.date.slice(0, 7);
    let group = groups.get(key);

    if (!group) {
      group = { key, label: monthLabel(key, locale), rows: [], income: 0, expense: 0 };
      groups.set(key, group);
    }

    group.rows.push(row);
    if (row.amount > 0) group.income += row.amount;
    else group.expense += Math.abs(row.amount);
  }

  // rows arrive sorted newest first, so insertion order is newest month first too
  return [...groups.values()];
}

export const QUICK_RANGES: { key: string; labelKey: string; range: () => { start: string; end: string } }[] = [
  { key: "current-month", labelKey: "currentMonth", range: currentMonthRange },
  { key: "previous-month", labelKey: "previousMonth", range: previousMonthRange },
  { key: "current-year", labelKey: "currentYear", range: currentYearRange },
  { key: "all", labelKey: "all", range: () => ({ start: "", end: "" }) },
];
