"use client";

import { useTranslations } from "next-intl";
import { usePanelFormat } from "../../../shared/format";

/** Maaş ödənişləri cədvəlləri üçün cari dilə bağlanmış format funksiyaları. */
export function usePaymentsFormat() {
  const t = useTranslations("panel.hr.enums");
  const fmt = usePanelFormat();

  return {
    money: fmt.money,
    date: fmt.date,
    dateTime: fmt.dateTime,
    /** "Yanvar 2026" */
    periodLabel: (year: number, month: number) =>
      `${t.has(`months.${month}`) ? t(`months.${month}`) : month} ${year}`,
  };
}
