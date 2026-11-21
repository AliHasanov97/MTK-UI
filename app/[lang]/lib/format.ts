// Shared display formatting for report/table dates across the panel.
//
// Hər funksiya `locale` parametri qəbul edir (default "az"). Panel/komponentlər
// `useLocale()`-dən gələn dəyəri ötürür.
//
// AZ formatı `Intl`-dən asılı deyil: bəzi brauzerlərdə `az` üçün ICU məlumatı
// yoxdur və `Intl` səssizcə root/İngilis formatına düşür (`AZN 1,234.56`,
// `M11 2026`). AZ default dil olduğu üçün onun formatı deterministikdir:
// minlik ".", onluq ",", tarix "gg.aa.iiii". Digər dillər üçün `Intl` işlədilir.

const pad = (n: number) => String(n).padStart(2, "0");

function azNumber(value: number, minFraction: number, maxFraction: number): string {
  const negative = value < 0;
  const rounded = Number(Math.abs(value).toFixed(maxFraction));
  const [integerPart, fractionRaw = ""] = rounded.toFixed(maxFraction).split(".");

  let fraction = fractionRaw.replace(/0+$/, "");
  while (fraction.length < minFraction) fraction += "0";

  const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}${grouped}${fraction ? `,${fraction}` : ""}`;
}

const decimalFormatters = new Map<string, Intl.NumberFormat>();
const moneyFormatters = new Map<string, Intl.NumberFormat>();
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

/**
 * Ədəd: min/max onluq rəqəmi ilə. AZ üçün əl ilə, digər dillər üçün `Intl`.
 *
 *   formatDecimal(1234.5, "az")        → "1.234,5"
 *   formatDecimal(1234.5, "ru")        → "1 234,5"
 *   formatDecimal(1234.5, "az", 2, 2)  → "1.234,50"
 */
export function formatDecimal(value: number, locale = "az", minFraction = 0, maxFraction = 2): string {
  if (locale === "az") return azNumber(value, minFraction, maxFraction);

  const key = `${locale}:${minFraction}:${maxFraction}`;
  let formatter = decimalFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      minimumFractionDigits: minFraction,
      maximumFractionDigits: maxFraction,
    });
    decimalFormatters.set(key, formatter);
  }
  return formatter.format(value);
}

/** "1.234,56 ₼" (az) / "1 234,56 ₼" (ru) — valyuta simvolu hər iki dildə eynidir. */
export function formatMoney(value: number, locale = "az"): string {
  if (locale === "az") return `${azNumber(value, 2, 2)}\u00A0₼`;
  // Qazax dilində `Intl` valyuta simvolunu "AZN" kimi verə bilər — simvol sabitdir.
  if (locale === "kk") return `${formatDecimal(value, "kk", 2, 2)}\u00A0₼`;
  if (locale === "en") return `${formatDecimal(value, "en", 2, 2)}\u00A0₼`;

  const key = `${locale}:money`;
  let formatter = moneyFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "AZN",
      maximumFractionDigits: 2,
    });
    moneyFormatters.set(key, formatter);
  }
  return formatter.format(value);
}

export function formatNumber(value: number, locale = "az", fractionDigits = 2): string {
  return formatDecimal(value, locale, fractionDigits, fractionDigits);
}

// "01.10.2026 14:35" — local time, for a real moment (ISO instant: a payment,
// a charge, a ledger entry). Distinct from a plain calendar date (contract
// validity, due date, a date-range filter boundary), which has no time of day
// and should stay date-only. Format hər iki dildə eynidir (dd.MM.yyyy HH:mm).
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function dateOnly(iso: string | null | undefined, locale = "az"): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";

  // AZ və KK üçün Intl-dən asılı olmayan sabit format: gg.aa.iiii (Asia/Baku).
  // `en-GB` həmişə mövcuddur və gün/ay/il sırasını dəyişmir.
  if (locale === "az" || locale === "kk") {
    const parts = new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Asia/Baku",
    }).format(date);
    return parts.replace(/\//g, ".");
  }

  let formatter = dateFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Asia/Baku",
    });
    dateFormatters.set(locale, formatter);
  }
  return formatter.format(date);
}

/** Siyahıları əlifba sırası ilə düzür — dilə uyğun qayda ilə. */
export function compareText(a: string, b: string, locale = "az", numeric = false): number {
  return a.localeCompare(b, locale, { numeric });
}
