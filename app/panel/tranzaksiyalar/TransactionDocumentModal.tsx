"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDateTime } from "../../lib/format";
import {
  PAYMENT_METHOD_LABELS,
  TRANSACTION_DIRECTION_LABELS,
  exportPaymentReceipt,
  getPayment,
  getPaymentAllocations,
  paymentMethodFromOrdinal,
  paymentStatusFromOrdinal,
  type PaymentAllocationDetailResponse,
  type PaymentResponse,
} from "../../lib/api/payments";
import { exportPurchasePdf, getPurchase, purchaseStatusLabel, type PurchaseResponse } from "../../lib/api/purchases-client";
import { Modal } from "../Modal";
import { SignedDocumentsPanel } from "../SignedDocuments";
import { EntityLink, partyHref, propertyHref } from "../EntityLinks";
import { errorMessage } from "../shared/errors";
import { saveBlobAsFile } from "../../lib/api/client";
import { formatMoney, formatSigned, type Row } from "./transactionHelpers";

/** Jurnal sətrinə bağlı sənədi (ödəniş, satınalma və ya tranzaksiya) göstərir. */
export function TransactionDocumentModal({
  row,
  accessToken,
  canUploadDocuments,
  onClose,
}: {
  row: Row;
  accessToken: string;
  canUploadDocuments: boolean;
  onClose: () => void;
}) {
  const [purchase, setPurchase] = useState<PurchaseResponse | null>(null);
  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [allocations, setAllocations] = useState<PaymentAllocationDetailResponse[]>([]);
  const isPurchase = row.documentType === "Purchase";
  const isPayment = row.documentType === "ResidentPayment" || row.documentType === "VendorPayment";
  const [loading, setLoading] = useState(isPurchase || isPayment);
  const [error, setError] = useState<string | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [purchasePdfLoading, setPurchasePdfLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (isPurchase) {
      getPurchase(accessToken, row.referenceId)
        .then((result) => { if (active) setPurchase(result); })
        .catch((err) => { if (active) setError(errorMessage(err)); })
        .finally(() => { if (active) setLoading(false); });
    } else if (isPayment) {
      Promise.all([
        getPayment(accessToken, row.referenceId),
        getPaymentAllocations(accessToken, row.referenceId).catch(() => []),
      ])
        .then(([paymentResult, allocationRows]) => {
          if (!active) return;
          setPayment(paymentResult);
          setAllocations(allocationRows);
        })
        .catch((err) => { if (active) setError(errorMessage(err)); })
        .finally(() => { if (active) setLoading(false); });
    }
    return () => { active = false; };
  }, [accessToken, isPayment, isPurchase, row.referenceId]);

  async function openReceiptInNewTab() {
    if (!isPayment) return;
    // Open the tab synchronously inside the click — opening it after the await
    // would be treated as a popup and blocked.
    const tab = window.open("", "_blank");
    setReceiptLoading(true);
    setError(null);
    try {
      const file = await exportPaymentReceipt(accessToken, row.referenceId);
      const url = URL.createObjectURL(file.blob);
      if (tab) {
        tab.location.href = url;
        // The new tab needs the blob only long enough to load it.
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } else {
        // Popups blocked entirely — fall back to a download.
        URL.revokeObjectURL(url);
        saveBlobAsFile(file.blob, file.fileName);
      }
    } catch (err) {
      tab?.close();
      setError(errorMessage(err));
    } finally {
      setReceiptLoading(false);
    }
  }

  async function downloadPurchasePdf() {
    if (!isPurchase) return;
    setPurchasePdfLoading(true);
    setError(null);
    try {
      const file = await exportPurchasePdf(accessToken, row.referenceId);
      saveBlobAsFile(file.blob, file.fileName);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPurchasePdfLoading(false);
    }
  }
  const fileTarget = isPayment
    ? { paymentId: row.referenceId }
    : isPurchase
      ? { purchaseId: row.referenceId }
      : { transactionId: row.id };
  const showPaymentProperty = row.documentType !== "VendorPayment";
  const showAllocationProperty =
    row.documentType !== "VendorPayment" && allocations.some((allocation) => !!allocation.propertyLabel);

  return (
    <Modal
      title={isPurchase ? "Satınalma qaiməsi" : row.documentType === "VendorPayment" ? "Tədarükçü ödənişi" : isPayment ? "Sakin ödənişi" : "Tranzaksiya sənədi"}
      onClose={onClose}
      wide
    >
      <div className="transaction-document-modal">
        {!isPurchase && !isPayment && (
          <section className="data-table-wrap purchase-detail-card">
            <h3>Tranzaksiya məlumatı</h3>
            <dl className="purchase-meta">
              <div><dt>Tarix</dt><dd>{formatDateTime(row.date)}</dd></div>
              <div><dt>Növ</dt><dd>{TRANSACTION_DIRECTION_LABELS[row.direction]}</dd></div>
              <div><dt>Kateqoriya</dt><dd>{row.category}</dd></div>
              <div><dt>Məbləğ</dt><dd className={row.amount < 0 ? "ledger-value-out" : "ledger-value-in"}>{formatSigned(row.amount)}</dd></div>
              <div className="transaction-document-description"><dt>Açıqlama</dt><dd>{row.note || "—"}</dd></div>
            </dl>
          </section>
        )}

        {loading && <p className="panel-page-lead">Əlaqəli sənəd yüklənir…</p>}
        {error && <p className="form-error" role="alert">{error}</p>}

        {purchase && (
          <section className="data-table-wrap purchase-lines">
            <div className="transaction-document-heading">
              <h3>Satınalma qaiməsi {purchase.invoiceNumber ?? ""}</h3>
              {canUploadDocuments && (
                <button type="button" className="panel-btn panel-btn-sm" onClick={downloadPurchasePdf} disabled={purchasePdfLoading}>
                  {purchasePdfLoading ? "PDF hazırlanır…" : "PDF yüklə"}
                </button>
              )}
              <Link className="panel-btn panel-btn-sm" href={`/panel/maliyye-emeliyyatlari/salinmalar/${purchase.id}`}>Satınalma detalı</Link>
            </div>
            <dl className="purchase-meta">
              <div><dt>Tədarükçü</dt><dd><Link className="owner-link" href={`/panel/tedarukculer/${purchase.vendorId}`}>{purchase.vendorName ?? "Tədarükçü"}</Link></dd></div>
              <div><dt>Tarix</dt><dd>{formatDateTime(purchase.purchaseDate)}</dd></div>
              <div><dt>Status</dt><dd>{purchaseStatusLabel(purchase.status)}</dd></div>
              <div><dt>Yekun</dt><dd>{formatMoney(purchase.totalAmount)}</dd></div>
              {purchase.note && <div className="transaction-document-description"><dt>Qeyd</dt><dd>{purchase.note}</dd></div>}
            </dl>
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead><tr><th>Nomenklatura</th><th className="vendor-th-amount">Miqdar</th><th className="vendor-th-amount">Vahid qiymət</th><th className="vendor-th-amount">Məbləğ</th></tr></thead>
                <tbody>{purchase.lines?.map((line) => (
                  <tr key={line.id}>
                    <td><Link className="owner-link" href={`/panel/inventar/materiallar/${line.nomenclatureId}`}>{line.nomenclatureName ?? line.nomenclatureCode ?? "Nomenklatura"}</Link></td>
                    <td className="vendor-amount">{line.quantity}</td>
                    <td className="vendor-amount">{formatMoney(line.unitPrice)}</td>
                    <td className="vendor-amount">{formatMoney(line.lineTotal)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </section>
        )}

        {payment && (
          <section className="data-table-wrap purchase-detail-card">
            <div className="transaction-document-heading">
              <h3>Ödəniş məlumatı</h3>
              {canUploadDocuments && (
                <button type="button" className="panel-btn panel-btn-sm" disabled={receiptLoading} onClick={openReceiptInNewTab}>
                  {receiptLoading ? "Qəbz açılır…" : "Qəbzə bax"}
                </button>
              )}
            </div>
            <dl className="purchase-meta">
              {payment.receiptNumber ? (
                <div><dt>Qəbz №</dt><dd>{String(payment.receiptNumber).padStart(8, "0")}</dd></div>
              ) : null}
              <div><dt>Ödəyən</dt><dd><EntityLink href={partyHref(payment)}>{payment.partyName}</EntityLink></dd></div>
              {showPaymentProperty && (
                <div><dt>Əlaqəli əmlak</dt><dd><EntityLink href={propertyHref(payment)} fallback="Ümumi ödəniş">{payment.propertyLabel}</EntityLink></dd></div>
              )}
              <div><dt>Tarix</dt><dd>{formatDateTime(payment.paymentDate)}</dd></div>
              <div><dt>Ödəniş üsulu</dt><dd>{PAYMENT_METHOD_LABELS[paymentMethodFromOrdinal(payment.paymentMethod)]}</dd></div>
              <div><dt>Status</dt><dd>{paymentStatusFromOrdinal(payment.status) === "Completed" ? "Tamamlanıb" : "Gözləyir"}</dd></div>
              <div><dt>Məbləğ</dt><dd>{formatMoney(payment.amount)}</dd></div>
              {payment.notes && <div className="transaction-document-description"><dt>Qeyd</dt><dd>{payment.notes}</dd></div>}
            </dl>
            {allocations.length > 0 && (
              <div className="owner-table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      {showAllocationProperty && <th>Əmlak</th>}
                      <th>Dövr</th>
                      <th>Haqq</th>
                      <th className="vendor-th-amount">Ödənilən</th>
                    </tr>
                  </thead>
                  <tbody>{allocations.map((allocation) => (
                    <tr key={allocation.id}>
                      {showAllocationProperty && <td><EntityLink href={propertyHref(allocation)}>{allocation.propertyLabel}</EntityLink></td>}
                      <td>{allocation.period ?? "—"}</td>
                      <td>{allocation.description ?? "Aylıq haqq"}</td>
                      <td className="vendor-amount">{formatMoney(allocation.allocatedAmount)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
        )}

        <section className="data-table-wrap purchase-detail-card transaction-files-card">
          <SignedDocumentsPanel accessToken={accessToken} target={fileTarget} canUpload={canUploadDocuments} />
        </section>
      </div>
    </Modal>
  );
}
