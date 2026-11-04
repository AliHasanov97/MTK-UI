import { ApiError, saveBlobAsFile } from "../../../lib/api/client";

export const MONTHS = [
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

export const money = (amount: number) =>
  `${amount.toLocaleString("az-AZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₼`;

// Gələn ayın əmək haqqı hələ hesablanmır — ay bitdikdən sonra hesablanır. Ona görə hesablama
// üçün icazəli (və səhifənin default) dövr keçmiş təqvim ayıdır (backend də eyni qaydaya tabedir).
export function previousCalendarMonth(now: Date) {
  const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return { year: previous.getFullYear(), month: previous.getMonth() + 1 };
}

export function parseApiError(err: unknown): { message: string; code?: string } {
  if (err instanceof ApiError) {
    if (err.status === 401 || err.status === 403) return { message: "Bu əməliyyat üçün icazəniz yoxdur." };
    try {
      const body = JSON.parse(err.message) as { error?: string; code?: string };
      if (body.error) return { message: body.error, code: body.code };
    } catch {
      /* ignore */
    }
    return { message: `Backend xətası (${err.status}): ${err.message}` };
  }
  return { message: "Backend-ə qoşulmaq mümkün olmadı." };
}

export async function download(promise: Promise<{ blob: Blob; fileName: string }>) {
  const { blob, fileName } = await promise;
  saveBlobAsFile(blob, fileName);
}
