import type { WorkExperience } from "../../../../lib/api/hr";

export const money = (amount: number) =>
  `${amount.toLocaleString("az-AZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₼`;

export const experienceText = (x: WorkExperience | null) =>
  x ? `${x.years} il, ${x.months} ay, ${x.days} gün` : "—";

export const yesNo = (v: boolean) => (v ? "Bəli" : "Xeyr");
