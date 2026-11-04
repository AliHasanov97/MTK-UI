import type { TransactionDirectionKey, TransactionDocumentType } from "../../lib/api/payments";

// Fetched unfiltered/unpaged from the API (large flat pull, sorted newest first) —
// the date range below is applied client-side. The generic QueryFilter mechanism
// doesn't reliably convert date strings server-side, so this sidesteps that
// entirely instead of shipping a range picker that silently does nothing.
export const FETCH_SIZE = 500;
export const PAGE_SIZE = 10;

const MONTHS_AZ = [
  "Yanvar",
  "Fevral",
  "Mart",
  "Aprel",
  "May",
  "İyun",
  "İyul",
  "Avqust",
  "Sentyabr",
  "Oktyabr",
  "Noyabr",
  "Dekabr",
];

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
const money = new Intl.NumberFormat("az-AZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatMoney(amount: number) {
  return `${money.format(Math.abs(amount))} ₼`;
}

export function formatSigned(amount: number) {
  if (Math.abs(amount) < 0.005) return "0,00 ₼";
  return `${amount > 0 ? "+" : "−"}${formatMoney(amount)}`;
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

export function formatDate(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-");
  return `${day}.${month}.${year}`;
}

export function monthLabel(key: string) {
  const [year, month] = key.split("-");
  return `${MONTHS_AZ[Number(month) - 1] ?? month} ${year}`;
}

export function groupByMonth(rows: Row[]): MonthGroup[] {
  const groups = new Map<string, MonthGroup>();

  for (const row of rows) {
    const key = row.date.slice(0, 7);
    let group = groups.get(key);

    if (!group) {
      group = { key, label: monthLabel(key), rows: [], income: 0, expense: 0 };
      groups.set(key, group);
    }

    group.rows.push(row);
    if (row.amount > 0) group.income += row.amount;
    else group.expense += Math.abs(row.amount);
  }

  // rows arrive sorted newest first, so insertion order is newest month first too
  return [...groups.values()];
}

export const QUICK_RANGES: { key: string; label: string; range: () => { start: string; end: string } }[] = [
  { key: "current-month", label: "Bu ay", range: currentMonthRange },
  { key: "previous-month", label: "Keçən ay", range: previousMonthRange },
  { key: "current-year", label: "Bu il", range: currentYearRange },
  { key: "all", label: "Hamısı", range: () => ({ start: "", end: "" }) },
];
