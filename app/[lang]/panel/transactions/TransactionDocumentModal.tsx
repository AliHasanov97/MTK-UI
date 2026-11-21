"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  exportPaymentReceipt,
  getPayment,
  getPaymentAllocations,
  paymentMethodFromOrdinal,
  paymentStatusFromOrdinal,
  type PaymentAllocationDetailResponse,
  type PaymentResponse,
} from "../../lib/api/payments";
import { exportPurchasePdf, getPurchase, type PurchaseResponse } from "../../lib/api/purchases-client";
import { Modal } from "../Modal";
import { SignedDocumentsPanel } from "../SignedDocuments";
import { EntityLink, partyHref, propertyHref } from "../EntityLinks";
import { useErrorMessages } from "../shared/errors";
import { usePanelFormat } from "../shared/format";
import { saveBlobAsFile } from "../../lib/api/client";
import { formatSigned, type Row } from "./transactionHelpers";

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
  const t = useTranslations("panel.transactions");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const [purchase, setPurchase] = useState<PurchaseResponse | null>(null);
  const [payment, setPayment] = useState<PaymentResponse | null>(null);
  const [allocations, setAllocations] = useState<PaymentAllocationDetailResponse[]>([]);
  const isPurchase = row.documentType === "Purchase";
  const isPayment = row.documentType === "ResidentPayment" || row.documentType === "VendorPayment";
  const [loading, setLoading] = useState(isPurchase || isPayment);
  const [error, setError] = useState<string | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [purchasePdfLoading, setPurchasePdfLoading] = useState(false);

  const directionLabel = (value: string) => (t.has(`direction.${value}`) ? t(`direction.${value}`) : value);
  const methodLabel = (value: string) => (t.has(`method.${value}`) ? t(`method.${value}`) : value);
  const paymentStatusLabel = (value: string) => (t.has(`paymentStatus.${value}`) ? t(`paymentStatus.${value}`) : value);
  const purchaseStatusLabel = (status: number) =>
    t.has(`purchaseStatus.${status}`) ? t(`purchaseStatus.${status}`) : t("purchaseStatusUnknown");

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
      title={
        isPurchase
          ? t("modal.titlePurchase")
          : row.documentType === "VendorPayment"
            ? t("modal.titleVendorPayment")
            : isPayment
              ? t("modal.titleResidentPayment")
              : t("modal.titleTransaction")
      }
      onClose={onClose}
      wide
    >
      <div className="transaction-document-modal">
        {!isPurchase && !isPayment && (
          <section className="data-table-wrap purchase-detail-card">
            <h3>{t("modal.transactionHeading")}</h3>
            <dl className="purchase-meta">
              <div><dt>{t("modal.date")}</dt><dd>{fmt.dateTime(row.date)}</dd></div>
              <div><dt>{t("modal.kind")}</dt><dd>{directionLabel(row.direction)}</dd></div>
              <div><dt>{t("modal.category")}</dt><dd>{row.category}</dd></div>
              <div><dt>{t("modal.amount")}</dt><dd className={row.amount < 0 ? "ledger-value-out" : "ledger-value-in"}>{formatSigned(row.amount, fmt.money)}</dd></div>
              <div className="transaction-document-description"><dt>{t("modal.description")}</dt><dd>{row.note || "—"}</dd></div>
            </dl>
          </section>
        )}

        {loading && <p className="panel-page-lead">{t("modal.loading")}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}

        {purchase && (
          <section className="data-table-wrap purchase-lines">
            <div className="transaction-document-heading">
              <h3>{t("modal.purchaseHeading", { number: purchase.invoiceNumber ?? "" })}</h3>
              {canUploadDocuments && (
                <button type="button" className="panel-btn panel-btn-sm" onClick={downloadPurchasePdf} disabled={purchasePdfLoading}>
                  {purchasePdfLoading ? t("modal.preparingPdf") : t("modal.downloadPdf")}
                </button>
              )}
              <Link className="panel-btn panel-btn-sm" href={`/panel/finance/charges/${purchase.id}`}>{t("modal.purchaseDetails")}</Link>
            </div>
            <dl className="purchase-meta">
              <div><dt>{t("modal.vendor")}</dt><dd><Link className="owner-link" href={`/panel/vendors/${purchase.vendorId}`}>{purchase.vendorName ?? t("modal.vendorFallback")}</Link></dd></div>
              <div><dt>{t("modal.date")}</dt><dd>{fmt.dateTime(purchase.purchaseDate)}</dd></div>
              <div><dt>{t("modal.status")}</dt><dd>{purchaseStatusLabel(purchase.status)}</dd></div>
              <div><dt>{t("modal.total")}</dt><dd>{fmt.money(purchase.totalAmount)}</dd></div>
              {purchase.note && <div className="transaction-document-description"><dt>{t("modal.note")}</dt><dd>{purchase.note}</dd></div>}
            </dl>
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead><tr><th>{t("modal.purchaseColumns.nomenclature")}</th><th className="vendor-th-amount">{t("modal.purchaseColumns.quantity")}</th><th className="vendor-th-amount">{t("modal.purchaseColumns.unitPrice")}</th><th className="vendor-th-amount">{t("modal.purchaseColumns.amount")}</th></tr></thead>
                <tbody>{purchase.lines?.map((line) => (
                  <tr key={line.id}>
                    <td><Link className="owner-link" href={`/panel/inventory/materials/${line.nomenclatureId}`}>{line.nomenclatureName ?? line.nomenclatureCode ?? t("modal.nomenclatureFallback")}</Link></td>
                    <td className="vendor-amount">{fmt.quantity(line.quantity)}</td>
                    <td className="vendor-amount">{fmt.money(line.unitPrice)}</td>
                    <td className="vendor-amount">{fmt.money(line.lineTotal)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </section>
        )}

        {payment && (
          <section className="data-table-wrap purchase-detail-card">
            <div className="transaction-document-heading">
              <h3>{t("modal.paymentHeading")}</h3>
              {canUploadDocuments && (
                <button type="button" className="panel-btn panel-btn-sm" disabled={receiptLoading} onClick={openReceiptInNewTab}>
                  {receiptLoading ? t("modal.openingReceipt") : t("modal.viewReceipt")}
                </button>
              )}
            </div>
            <dl className="purchase-meta">
              {payment.receiptNumber ? (
                <div><dt>{t("modal.receiptNumber")}</dt><dd>{String(payment.receiptNumber).padStart(8, "0")}</dd></div>
              ) : null}
              <div><dt>{t("modal.payer")}</dt><dd><EntityLink href={partyHref(payment)}>{payment.partyName}</EntityLink></dd></div>
              {showPaymentProperty && (
                <div><dt>{t("modal.property")}</dt><dd><EntityLink href={propertyHref(payment)} fallback={t("modal.generalPayment")}>{payment.propertyLabel}</EntityLink></dd></div>
              )}
              <div><dt>{t("modal.paymentDate")}</dt><dd>{fmt.dateTime(payment.paymentDate)}</dd></div>
              <div><dt>{t("modal.paymentMethod")}</dt><dd>{methodLabel(paymentMethodFromOrdinal(payment.paymentMethod))}</dd></div>
              <div><dt>{t("modal.status")}</dt><dd>{paymentStatusLabel(paymentStatusFromOrdinal(payment.status))}</dd></div>
              <div><dt>{t("modal.amount")}</dt><dd>{fmt.money(payment.amount)}</dd></div>
              {payment.notes && <div className="transaction-document-description"><dt>{t("modal.note")}</dt><dd>{payment.notes}</dd></div>}
            </dl>
            {allocations.length > 0 && (
              <div className="owner-table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      {showAllocationProperty && <th>{t("modal.allocationColumns.property")}</th>}
                      <th>{t("modal.allocationColumns.period")}</th>
                      <th>{t("modal.allocationColumns.charge")}</th>
                      <th className="vendor-th-amount">{t("modal.allocationColumns.paid")}</th>
                    </tr>
                  </thead>
                  <tbody>{allocations.map((allocation) => (
                    <tr key={allocation.id}>
                      {showAllocationProperty && <td><EntityLink href={propertyHref(allocation)}>{allocation.propertyLabel}</EntityLink></td>}
                      <td>{allocation.period ?? "—"}</td>
                      <td>{allocation.description ?? t("modal.monthlyFee")}</td>
                      <td className="vendor-amount">{fmt.money(allocation.allocatedAmount)}</td>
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
