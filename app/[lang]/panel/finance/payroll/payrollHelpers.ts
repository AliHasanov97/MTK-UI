import { ApiError, saveBlobAsFile } from "../../../lib/api/client";

const capitalize = (text: string) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text);

/** "{ay} {il}" — cari dilin Intl ay adları ilə (məs. "Sentyabr 2026" / "Сентябрь 2026"). */
export function formatMonthYear(year: number, month: number, locale = "az") {
  const label = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
  // AZ ay adları böyük hərflə yazılır; RU-da Intl çıxışı cümlə daxilində işlədilir.
  return locale.startsWith("az") ? capitalize(label) : label;
}

// Gələn ayın əmək haqqı hələ hesablanmır — ay bitdikdən sonra hesablanır. Ona görə hesablama
// üçün icazəli (və səhifənin default) dövr keçmiş təqvim ayıdır (backend də eyni qaydaya tabedir).
export function previousCalendarMonth(now: Date) {
  const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return { year: previous.getFullYear(), month: previous.getMonth() + 1 };
}

/** Backend cavabındakı maşın oxunan `code` (məs. "PayrollRun.NotFound"). */
export function apiErrorCode(err: unknown): string | undefined {
  if (!(err instanceof ApiError)) return undefined;
  try {
    const body = JSON.parse(err.message) as { code?: string };
    return body.code;
  } catch {
    return undefined;
  }
}

export async function download(promise: Promise<{ blob: Blob; fileName: string }>) {
  const { blob, fileName } = await promise;
  saveBlobAsFile(blob, fileName);
}
