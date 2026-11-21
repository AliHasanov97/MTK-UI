"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  getSalaryPaymentsByEmployee,
  paymentMethodFromOrdinal,
  type SalaryPaymentResponse,
} from "../../../../lib/api/payments";
import { usePaymentsFormat } from "./paymentsFormat";
import { useErrorMessages } from "../../../shared/errors";

/**
 * Manual (fərdi) maaş ödənişlərinin cədvəli. Hazırda `PaymentsTab`-a qoşulmayıb —
 * gələcəkdə ayrıca alt-tab kimi istifadə üçün saxlanılır.
 */
export function SalaryPaymentsSubTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
  const t = useTranslations("panel.hr.employees.payments.salaryPayments");
  const te = useTranslations("panel.hr.enums");
  const tc = useTranslations("panel.common");
  const fmt = usePaymentsFormat();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [salaryPayments, setSalaryPayments] = useState<SalaryPaymentResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSalaryPaymentsByEmployee(accessToken, employeeId)
      .then((payments) => {
        setSalaryPayments([...payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, employeeId, errorMessage]);

  const paymentMethodText = (method: number) => {
    const key = paymentMethodFromOrdinal(method);
    return key && te.has(`paymentMethods.${key}`) ? te(`paymentMethods.${key}`) : String(method);
  };

  const statusText = (status: number) =>
    te.has(`salaryPaymentStatus.${status}`) ? te(`salaryPaymentStatus.${status}`) : String(status);

  if (error) return <p className="form-error">{error}</p>;
  if (!salaryPayments) return <p className="panel-page-lead">{tc("loading")}</p>;

  if (salaryPayments.length === 0) {
    return (
      <div className="hr-empty">
        <strong>{t("emptyTitle")}</strong>
        <span>{t("emptyText")}</span>
      </div>
    );
  }

  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>{t("columns.date")}</th>
            <th>{t("columns.period")}</th>
            <th style={{ textAlign: "right" }}>{t("columns.baseSalary")}</th>
            <th style={{ textAlign: "right" }}>{t("columns.bonuses")}</th>
            <th style={{ textAlign: "right" }}>{t("columns.adjustments")}</th>
            <th style={{ textAlign: "right" }}>{t("columns.total")}</th>
            <th style={{ textAlign: "center" }}>{t("columns.paymentMethod")}</th>
            <th style={{ textAlign: "center" }}>{t("columns.status")}</th>
          </tr>
        </thead>
        <tbody>
          {salaryPayments.map((payment) => (
            <tr key={payment.id}>
              <td>{fmt.date(payment.paymentDate)}</td>
              <td>{t("monthYear", { month: payment.salaryMonth, year: payment.salaryYear })}</td>
              <td style={{ textAlign: "right" }}>{fmt.money(payment.baseSalary)}</td>
              <td style={{ textAlign: "right" }}>{fmt.money(payment.totalBonuses)}</td>
              <td style={{ textAlign: "right" }}>{fmt.money(payment.totalAdjustments)}</td>
              <td style={{ textAlign: "right", fontWeight: 600 }}>{fmt.money(payment.grossSalary)}</td>
              <td style={{ textAlign: "center" }}>{paymentMethodText(payment.paymentMethod)}</td>
              <td style={{ textAlign: "center" }}>
                <span
                  className={`panel-role-tag ${
                    payment.status === 2 ? "panel-role-tag-good" : ""
                  }`}
                >
                  {statusText(payment.status)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
