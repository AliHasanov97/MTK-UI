"use client";

import { useTranslations } from "next-intl";
import type { WorkExperience } from "../../../../lib/api/hr";
import { usePanelFormat } from "../../../shared/format";

/** İşçi kartı üçün cari dilə bağlanmış göstərmə funksiyaları. */
export function useEmployeeDetailFormat() {
  const t = useTranslations("panel.hr.employees");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();

  return {
    money: fmt.money,
    experienceText: (x: WorkExperience | null) =>
      x ? t("experience", { years: x.years, months: x.months, days: x.days }) : tc("emptyValue"),
    yesNo: (v: boolean) => (v ? tc("yes") : tc("no")),
  };
}
