import { dateOnly, formatDateTime } from "../../lib/format";

// Panel səhifələri üzrə ortaq göstərmə formatları.
// Yeni format funksiyası lazım olsa, səhifədə yox, burada əlavə olunur.

export { dateOnly, formatDateTime };

const moneyFormatter = new Intl.NumberFormat("az-AZ", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "1 234,56 ₼" */
export const formatMoney = (amount: number) => `${moneyFormatter.format(amount)} ₼`;

const quantityFormatter = new Intl.NumberFormat("az-AZ", { maximumFractionDigits: 2 });

/** Miqdar (ədəd/metr/kq) — valyuta işarəsi olmadan. */
export const formatQuantity = (amount: number) => quantityFormatter.format(amount);
