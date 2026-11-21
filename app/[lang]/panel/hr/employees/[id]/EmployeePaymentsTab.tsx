"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PayslipsSubTab } from "./PayslipsSubTab";
import { VacationPaysSubTab } from "./VacationPaysSubTab";

type PaymentSubTab = "vacation" | "payslip";

/** İşçinin maaş ödənişləri: payslip və məzuniyyət haqqı alt-tabları. */
export function PaymentsTab({
  accessToken,
  employeeId,
  employeeFullName,
}: {
  accessToken: string;
  employeeId: string;
  employeeFullName: string;
}) {
  const t = useTranslations("panel.hr.employees.payments");
  const [subTab, setSubTab] = useState<PaymentSubTab>("payslip");

  return (
    <section className="hr-section">
      <h3 className="hr-section-title">{t("title")}</h3>
      <p className="hr-note">{t("note", { name: employeeFullName })}</p>

      <div style={{ display: "flex", gap: 8, marginBottom: 20, borderBottom: "1px solid #e0e0e0" }}>
        <button
          type="button"
          onClick={() => setSubTab("payslip")}
          style={{
            padding: "8px 16px",
            background: "none",
            border: "none",
            borderBottom: subTab === "payslip" ? "2px solid #007bff" : "2px solid transparent",
            color: subTab === "payslip" ? "#007bff" : "#666",
            fontWeight: subTab === "payslip" ? 600 : 400,
            cursor: "pointer",
          }}
        >
          {t("payslipTab")}
        </button>
        <button
          type="button"
          onClick={() => setSubTab("vacation")}
          style={{
            padding: "8px 16px",
            background: "none",
            border: "none",
            borderBottom: subTab === "vacation" ? "2px solid #007bff" : "2px solid transparent",
            color: subTab === "vacation" ? "#007bff" : "#666",
            fontWeight: subTab === "vacation" ? 600 : 400,
            cursor: "pointer",
          }}
        >
          {t("vacationTab")}
        </button>
      </div>

      {subTab === "payslip" && <PayslipsSubTab accessToken={accessToken} employeeId={employeeId} />}
      {subTab === "vacation" && <VacationPaysSubTab accessToken={accessToken} employeeId={employeeId} />}
    </section>
  );
}
