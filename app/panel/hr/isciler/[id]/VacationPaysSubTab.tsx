"use client";

import { useEffect, useState } from "react";
import {
  getVacationPaysByEmployee,
  payVacationPay,
  PAYMENT_METHOD_LABELS,
  vacationPayStatusLabel,
  type PaymentMethodKey,
  type VacationPayResponse,
} from "../../../../lib/api/payments";
import { formatDate, hrErrorMessage } from "../../shared";
import { Modal } from "../../../Modal";
import { money } from "./paymentsFormat";

export function VacationPaysSubTab({
  accessToken,
  employeeId,
}: {
  accessToken: string;
  employeeId: string;
}) {
  const [vacationPays, setVacationPays] = useState<VacationPayResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedPay, setSelectedPay] = useState<VacationPayResponse | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    getVacationPaysByEmployee(accessToken, employeeId)
      .then((pays) => {
        setVacationPays([...pays].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setError(null);
      })
      .catch((err) => setError(hrErrorMessage(err)));
  }, [accessToken, employeeId, reloadKey]);

  if (error) return <p className="form-error">{error}</p>;
  if (!vacationPays) return <p className="panel-page-lead">Yüklənir…</p>;

  if (vacationPays.length === 0) {
    return (
      <div className="hr-empty">
        <strong>Məzuniyyət ödənişi yoxdur</strong>
        <span>İşçiyə hələ məzuniyyət əmri verilməyib və ya məzuniyyət ödənişi yaradılmayıb.</span>
      </div>
    );
  }

  return (
    <>
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Məzuniyyət dövrü</th>
              <th style={{ textAlign: "center" }}>Günlər</th>
              <th style={{ textAlign: "center" }}>Orta aylıq</th>
              <th style={{ textAlign: "center" }}>Orta günlük</th>
              <th style={{ textAlign: "right" }}>Məbləğ</th>
              <th style={{ textAlign: "center" }}>Son ödəmə</th>
              <th style={{ textAlign: "center" }}>Status</th>
              <th style={{ textAlign: "center" }}>Əməliyyatlar</th>
            </tr>
          </thead>
          <tbody>
            {vacationPays.map((pay) => {
              const isPending = pay.status === 1;
              const isPaid = pay.status === 2;
              const today = new Date();
              const dueDate = new Date(pay.dueDate);
              const isOverdue = isPending && dueDate < today;

              return (
                <tr key={pay.id}>
                  <td>
                    {formatDate(pay.vacationStartDate)} – {formatDate(pay.vacationEndDate)}
                  </td>
                  <td style={{ textAlign: "center" }}>{pay.vacationDays}</td>
                  <td style={{ textAlign: "center" }}>{money(pay.averageMonthlyWage)}</td>
                  <td style={{ textAlign: "center" }}>{money(pay.averageDailyWage)}</td>
                  <td style={{ textAlign: "right", fontWeight: 600 }}>{money(pay.totalAmount)}</td>
                  <td style={{ textAlign: "center" }}>
                    <span style={{ color: isOverdue ? "#dc3545" : "#666", fontWeight: isOverdue ? 600 : 400 }}>
                      {formatDate(pay.dueDate)}
                    </span>
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <span
                      className={`panel-role-tag ${isPaid ? "panel-role-tag-good" : isOverdue ? "panel-role-tag-bad" : ""}`}
                    >
                      {vacationPayStatusLabel(pay.status)}
                      {isOverdue && " (gecikdi)"}
                    </span>
                  </td>
                  <td style={{ textAlign: "center" }}>
                    {isPending ? (
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm panel-btn-primary"
                        onClick={() => setSelectedPay(pay)}
                      >
                        Ödə
                      </button>
                    ) : (
                      <span style={{ fontSize: 13, color: "#999" }}>
                        {pay.paidAt ? formatDate(pay.paidAt) : "—"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selectedPay && (
        <PayVacationPayModal
          accessToken={accessToken}
          vacationPay={selectedPay}
          onClose={() => setSelectedPay(null)}
          onPaid={() => {
            setSelectedPay(null);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </>
  );
}

function PayVacationPayModal({
  accessToken,
  vacationPay,
  onClose,
  onPaid,
}: {
  accessToken: string;
  vacationPay: VacationPayResponse;
  onClose: () => void;
  onPaid: () => void;
}) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodKey>("BankTransfer");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePay() {
    setPaying(true);
    setError(null);
    try {
      await payVacationPay(accessToken, vacationPay.id, paymentMethod);
      onPaid();
    } catch (err) {
      setError(hrErrorMessage(err));
      setPaying(false);
    }
  }

  return (
    <Modal title="Məzuniyyət Haqqını Ödə" onClose={onClose}>
      <div style={{ marginBottom: "1.5rem" }}>
        <div style={{ marginBottom: "1rem" }}>
          <strong>{vacationPay.employeeFullName}</strong>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", fontSize: 14 }}>
          <div>
            <span style={{ color: "#666" }}>Məzuniyyət:</span>{" "}
            <strong>
              {formatDate(vacationPay.vacationStartDate)} – {formatDate(vacationPay.vacationEndDate)}
            </strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>Günlər:</span> <strong>{vacationPay.vacationDays}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>Orta aylıq maaş:</span>{" "}
            <strong>{money(vacationPay.averageMonthlyWage)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>Orta günlük:</span> <strong>{money(vacationPay.averageDailyWage)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>Son ödəmə:</span> <strong>{formatDate(vacationPay.dueDate)}</strong>
          </div>
          <div>
            <span style={{ color: "#666" }}>Məbləğ:</span>{" "}
            <strong style={{ fontSize: 16, color: "#28a745" }}>{money(vacationPay.totalAmount)}</strong>
          </div>
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="payment-method">Ödəniş üsulu</label>
        <select
          id="payment-method"
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodKey)}
        >
          <option value="BankTransfer">{PAYMENT_METHOD_LABELS.BankTransfer}</option>
          <option value="Cash">{PAYMENT_METHOD_LABELS.Cash}</option>
          <option value="Card">{PAYMENT_METHOD_LABELS.Card}</option>
        </select>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="form-actions">
        <button type="button" className="panel-btn" onClick={onClose}>
          Ləğv et
        </button>
        <button type="button" className="panel-btn panel-btn-primary" disabled={paying} onClick={handlePay}>
          {paying ? "Ödənilir…" : "Ödəniş et"}
        </button>
      </div>
    </Modal>
  );
}
