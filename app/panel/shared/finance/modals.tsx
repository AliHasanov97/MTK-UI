"use client";

import { useEffect, useState } from "react";
import { useCanPay } from "../../../lib/auth/roles";
import { ApiError, saveBlobAsFile } from "../../../lib/api/client";
import { formatDateTime } from "../../../lib/format";
import {
  CHARGE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  chargeStatusFromOrdinal,
  exportPaymentReceipt,
  getChargeAllocations,
  getPaymentAllocations,
  paymentMethodFromOrdinal,
  paymentStatusFromOrdinal,
  receiptNumberLabel,
  type ChargeAllocationResponse,
  type ChargeResponse,
  type PaymentAllocationDetailResponse,
  type PaymentResponse,
} from "../../../lib/api/payments";
import { Modal } from "../../Modal";
import { SignedDocumentsPanel } from "../../SignedDocuments";
import { EntityLink, propertyHref } from "../../EntityLinks";
import {
  chargeDescription,
  chargeStatusTagClass,
  formatPeriod,
  paymentStatusTagClass,
} from "./helpers";
import { useCreatedBy, useCreatedByMap } from "./hooks";

/**
 * A charge's own detail: what it was for, its paid/remaining state, and
 * exactly which payment(s) — and how much of each — paid it down. Fetched
 * lazily, once, when opened — mirrors PaymentDetailModal's click-to-open
 * pattern instead of an inline expand/dropdown row.
 */
export function ChargeDetailModal({
  accessToken,
  charge,
  onClose,
}: {
  accessToken: string;
  charge: ChargeResponse;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<ChargeAllocationResponse[] | null>(null);
  const remaining = charge.amount - charge.paidAmount;
  const createdBy = useCreatedBy(accessToken, "Charge", charge.id);
  const allocationCreators = useCreatedByMap(accessToken, "PaymentAllocation");

  useEffect(() => {
    getChargeAllocations(accessToken, charge.id).then(setRows);
  }, [accessToken, charge.id]);

  return (
    <Modal title="Haqq təfərrüatı" onClose={onClose} wide>
      <div className="transaction-document-modal">
        <section className="data-table-wrap purchase-detail-card">
          <h3>Haqq təfərrüatı</h3>
          <dl className="purchase-meta">
            <div><dt>Tarix</dt><dd>{formatDateTime(charge.createdAt)}</dd></div>
            <div><dt>Məbləğ</dt><dd>{charge.amount.toFixed(2)} ₼</dd></div>
            <div><dt>Ödənilib</dt><dd>{charge.paidAmount.toFixed(2)} ₼</dd></div>
            <div>
              <dt>Status</dt>
              <dd>
                <span className={`panel-role-tag ${chargeStatusTagClass(chargeStatusFromOrdinal(charge.status))}`}>
                  {CHARGE_STATUS_LABELS[chargeStatusFromOrdinal(charge.status)]}
                </span>
              </dd>
            </div>
            <div className="transaction-document-description"><dt>Açıqlama</dt><dd>{chargeDescription(charge)}.</dd></div>
          </dl>
          {createdBy && <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>Əməliyyatı icra etdi: <strong>{createdBy}</strong></p>}
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h3>Bölgü — bu haqqı hansı ödənişlər qarşılayıb</h3>
          {rows === null ? (
            <p className="panel-page-lead">Bölgü məlumatı yüklənir…</p>
          ) : rows.length === 0 ? (
            <p className="panel-page-lead">Bu haqqa hələ heç bir ödəniş tətbiq olunmayıb.</p>
          ) : (
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ödəniş tarixi</th>
                    <th className="vendor-th-amount">Bu haqqa tətbiq (₼)</th>
                    <th className="vendor-th-amount">Qalıq (₼)</th>
                    <th>İcra edən</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a, i) => (
                    <tr key={i}>
                      <td>{formatDateTime(a.paymentDate)}</td>
                      <td className="vendor-amount">{a.allocatedAmount.toFixed(2)}</td>
                      <td className={`vendor-amount ${a.remainingDebtAfterPayment > 0.005 ? "owner-balance-tag-debt" : "owner-balance-tag-credit"}`}>
                        {a.remainingDebtAfterPayment.toFixed(2)}
                      </td>
                      <td>{allocationCreators[a.id] ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {rows !== null && rows.length === 0 && remaining > 0.005 && (
            <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>
              Qalıq borc: <strong className="owner-balance-tag-debt">{remaining.toFixed(2)} ₼</strong>
            </p>
          )}
        </section>
      </div>
    </Modal>
  );
}

/**
 * The "where did my 100 AZN go" receipt — fetched lazily, once, when opened.
 * A formal statement (what was paid, when, how) up top, then an itemised
 * table of exactly which debt(s) it settled — like a real payment receipt.
 */
export function PaymentDetailModal({
  accessToken,
  payment,
  onClose,
}: {
  accessToken: string;
  payment: PaymentResponse;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<PaymentAllocationDetailResponse[] | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [hasDocument, setHasDocument] = useState(false);
  const canUploadDocuments = useCanPay();
  const createdBy = useCreatedBy(accessToken, "Payment", payment.id);
  const allocationCreators = useCreatedByMap(accessToken, "PaymentAllocation");

  useEffect(() => {
    getPaymentAllocations(accessToken, payment.id).then(setRows);
  }, [accessToken, payment.id]);

  async function handleDownload() {
    setDownloading(true);
    setDownloadError(null);
    try {
      const { blob, fileName } = await exportPaymentReceipt(accessToken, payment.id);
      saveBlobAsFile(blob, fileName);
    } catch (err) {
      setDownloadError(err instanceof ApiError ? `Xəta (${err.status})` : "Qəbz yüklənə bilmədi.");
    } finally {
      setDownloading(false);
    }
  }

  const allocatedTotal = rows?.reduce((sum, r) => sum + r.allocatedAmount, 0) ?? 0;
  const unallocated = payment.amount - allocatedTotal;
  const status = paymentStatusFromOrdinal(payment.status);
  const methodLabel = PAYMENT_METHOD_LABELS[paymentMethodFromOrdinal(payment.paymentMethod)];
  // Only a payment spanning several units needs to say which one each charge
  // belongs to — skip the column entirely for a single-property/vendor payment.
  const showPropertyColumn = rows?.some((r) => r.apartmentId || r.garageId) ?? false;

  return (
    <Modal title="Ödəniş sənədi" onClose={onClose} wide>
      <div className="transaction-document-modal">
        <section className="data-table-wrap purchase-detail-card">
          <div className="transaction-document-heading">
            <h3>{receiptNumberLabel(payment.receiptNumber) ?? "Ödəniş sənədi"}</h3>
            {!hasDocument && canUploadDocuments && (
              <button type="button" className="panel-btn panel-btn-sm" disabled={downloading} onClick={handleDownload}>
                {downloading ? "Yüklənir…" : "Qəbzi yüklə (PDF)"}
              </button>
            )}
          </div>
          <dl className="purchase-meta">
            <div><dt>Tarix</dt><dd>{formatDateTime(payment.paymentDate)}</dd></div>
            <div><dt>Məbləğ</dt><dd>{payment.amount.toFixed(2)} ₼</dd></div>
            <div><dt>Ödəniş üsulu</dt><dd>{methodLabel}</dd></div>
            <div>
              <dt>Status</dt>
              <dd>
                <span className={`panel-role-tag ${paymentStatusTagClass(status)}`}>
                  {status === "Completed" ? "Tamamlanıb" : "Gözləyir"}
                </span>
              </dd>
            </div>
            {payment.notes && <div className="transaction-document-description"><dt>Qeyd</dt><dd>{payment.notes}</dd></div>}
          </dl>
          {downloadError && <p className="form-error">{downloadError}</p>}
          {createdBy && <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>Əməliyyatı icra etdi: <strong>{createdBy}</strong></p>}
          {status !== "Completed" && (
            <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>Bu ödəniş hələ gözləmə statusundadır, tamamlanmayıb.</p>
          )}
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h3>Bölgü — bu ödəniş haraya getdi</h3>
          {rows === null ? (
            <p className="panel-page-lead">Bölgü məlumatı yüklənir…</p>
          ) : rows.length === 0 ? (
            <p className="panel-page-lead">
              Bu ödəniş hələ heç bir haqqa tətbiq olunmayıb — tam {payment.amount.toFixed(2)} ₼ sahibin hesabında
              avans kimi saxlanılır.
            </p>
          ) : (
            <>
              <div className="owner-table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      {showPropertyColumn && <th>Əmlak</th>}
                      <th>Haqq</th>
                      <th className="vendor-th-amount">Məbləğ (₼)</th>
                      <th className="vendor-th-amount">Tətbiq (₼)</th>
                      <th className="vendor-th-amount">Qalıq (₼)</th>
                      <th>İcra edən</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.chargeId}>
                        {showPropertyColumn && <td><EntityLink href={propertyHref(r)}>{r.propertyLabel}</EntityLink></td>}
                        <td>{r.description ?? formatPeriod(r.period)}</td>
                        <td className="vendor-amount">{r.chargeAmount.toFixed(2)}</td>
                        <td className="vendor-amount">{r.allocatedAmount.toFixed(2)}</td>
                        <td className={`vendor-amount ${r.remainingDebtAfterPayment > 0.005 ? "owner-balance-tag-debt" : "owner-balance-tag-credit"}`}>
                          {r.remainingDebtAfterPayment.toFixed(2)}
                        </td>
                        <td>{allocationCreators[r.id] ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {unallocated > 0.005 && (
                <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>
                  Qalan <strong>{unallocated.toFixed(2)} ₼</strong> sahibin hesabında avans kimi saxlanılır və
                  növbəti haqqa avtomatik tətbiq olunacaq.
                </p>
              )}
            </>
          )}
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <SignedDocumentsPanel
            accessToken={accessToken}
            target={{ paymentId: payment.id }}
            canUpload={canUploadDocuments}
            onAttachmentsChange={(list) => setHasDocument(list.length > 0)}
          />
        </section>
      </div>
    </Modal>
  );
}
