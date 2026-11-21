"use client";

import { useMemo } from "react";
import { useLocale } from "next-intl";
import { dateOnly, formatDateTime, formatDecimal } from "../../lib/format";

// Panel səhifələri üzrə ortaq göstərmə formatları.
// Yeni format funksiyası lazım olsa, səhifədə yox, burada əlavə olunur.
// AZ formatı `Intl`-dən asılı deyil (bax: lib/format.ts) — brauzerdə `az`
// üçün ICU məlumatı olmayanda da "1.234,56 ₼" düzgün çıxır.

export { dateOnly, formatDateTime };

/** "1.234,56 ₼" — valyuta simvolu hər iki dildə eynidir. */
export function formatMoney(amount: number, locale = "az") {
  return `${formatDecimal(amount, locale, 2, 2)} ₼`;
}

/** Miqdar (ədəd/metr/kq) — valyuta işarəsi olmadan. */
export function formatQuantity(amount: number, locale = "az") {
  return formatDecimal(amount, locale, 0, 2);
}

/** Komponentlər üçün: cari dilə bağlanmış format funksiyaları. */
export function usePanelFormat() {
  const locale = useLocale();
  return useMemo(
    () => ({
      money: (amount: number) => formatMoney(amount, locale),
      quantity: (amount: number) => formatQuantity(amount, locale),
      number: (amount: number, digits = 2) => formatDecimal(amount, locale, digits, digits),
      date: (iso: string | null | undefined) => dateOnly(iso, locale),
      dateTime: (iso: string | null | undefined) => formatDateTime(iso),
    }),
    [locale],
  );
}
