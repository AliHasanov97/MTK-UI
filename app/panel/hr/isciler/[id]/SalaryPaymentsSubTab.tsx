"use client";

import { useEffect, useState } from "react";
import {
  getSalaryPaymentsByEmployee,
  paymentMethodLabel,
  salaryPaymentStatusLabel,
  type SalaryPaymentResponse,
} from "../../../../lib/api/payments";
import { formatDate, hrErrorMessage } from "../../shared";
import { money } from "./paymentsFormat";

/**
 * Manual (fərdi) maaş ödənişlərinin cədvəli. Hazırda `PaymentsTab`-a qoşulmayıb —
 * gələcəkdə ayrıca alt-tab kimi istifadə üçün saxlanılır.
 */
export function SalaryPaymentsSubTab({ accessToken, employeeId }: { accessToken: string; employeeId: string }) {
  const [salaryPayments, setSalaryPayments] = useState<SalaryPaymentResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSalaryPaymentsByEmployee(accessToken, employeeId)
      .then((payments) => {
        setSalaryPayments([...payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setError(null);
      })
      .catch((err) => setError(hrErrorMessage(err)));
  }, [accessToken, employeeId]);

  if (error) return <p className="form-error">{error}</p>;
  if (!salaryPayments) return <p className="panel-page-lead">Yüklənir…</p>;

  if (salaryPayments.length === 0) {
    return (
      <div className="hr-empty">
        <strong>Manual ödəniş yoxdur</strong>
        <span>İşçiyə hələ fərdi maaş ödənişi edilməyib.</span>
      </div>
    );
  }

  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Tarix</th>
            <th>Dövr (Ay/İl)</th>
            <th style={{ textAlign: "right" }}>Baza maaş</th>
            <th style={{ textAlign: "right" }}>Bonuslar</th>
            <th style={{ textAlign: "right" }}>Düzəlişlər</th>
            <th style={{ textAlign: "right" }}>Ümumi məbləğ</th>
            <th style={{ textAlign: "center" }}>Ödəniş üsulu</th>
            <th style={{ textAlign: "center" }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {salaryPayments.map((payment) => (
            <tr key={payment.id}>
              <td>{formatDate(payment.paymentDate)}</td>
              <td>{payment.salaryMonth}/{payment.salaryYear}</td>
              <td style={{ textAlign: "right" }}>{money(payment.baseSalary)}</td>
              <td style={{ textAlign: "right" }}>{money(payment.totalBonuses)}</td>
              <td style={{ textAlign: "right" }}>{money(payment.totalAdjustments)}</td>
              <td style={{ textAlign: "right", fontWeight: 600 }}>{money(payment.grossSalary)}</td>
              <td style={{ textAlign: "center" }}>{paymentMethodLabel(payment.paymentMethod)}</td>
              <td style={{ textAlign: "center" }}>
                <span
                  className={`panel-role-tag ${
                    payment.status === 2 ? "panel-role-tag-good" : ""
                  }`}
                >
                  {salaryPaymentStatusLabel(payment.status)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
