"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useCanPay } from "../../../lib/auth/roles";
import { ApiError, saveBlobAsFile } from "../../../lib/api/client";
import {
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
import { usePanelFormat } from "../format";
import {
  chargeStatusTagClass,
  paymentStatusTagClass,
  useChargeDescription,
  useFormatPeriod,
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
  const t = useTranslations("panel.sharedFinance");
  const fmt = usePanelFormat();
  const describeCharge = useChargeDescription();
  const [rows, setRows] = useState<ChargeAllocationResponse[] | null>(null);
  const remaining = charge.amount - charge.paidAmount;
  const createdBy = useCreatedBy(accessToken, "Charge", charge.id);
  const allocationCreators = useCreatedByMap(accessToken, "PaymentAllocation");
  const status = chargeStatusFromOrdinal(charge.status);
  const number = (value: number) =>
    fmt.number(value);

  useEffect(() => {
    getChargeAllocations(accessToken, charge.id).then(setRows);
  }, [accessToken, charge.id]);

  return (
    <Modal title={t("chargeDetail.title")} onClose={onClose} wide>
      <div className="transaction-document-modal">
        <section className="data-table-wrap purchase-detail-card">
          <h3>{t("chargeDetail.title")}</h3>
          <dl className="purchase-meta">
            <div><dt>{t("common.date")}</dt><dd>{fmt.dateTime(charge.createdAt)}</dd></div>
            <div><dt>{t("common.amount")}</dt><dd>{fmt.money(charge.amount)}</dd></div>
            <div><dt>{t("chargeDetail.paid")}</dt><dd>{fmt.money(charge.paidAmount)}</dd></div>
            <div>
              <dt>{t("common.status")}</dt>
              <dd>
                <span className={`panel-role-tag ${chargeStatusTagClass(status)}`}>
                  {t.has(`status.${status}`) ? t(`status.${status}`) : status}
                </span>
              </dd>
            </div>
            <div className="transaction-document-description"><dt>{t("chargeDetail.description")}</dt><dd>{describeCharge(charge)}.</dd></div>
          </dl>
          {createdBy && (
            <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>
              {t.rich("chargeDetail.createdBy", {
                name: createdBy,
                strong: (chunks) => <strong>{chunks}</strong>,
              })}
            </p>
          )}
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h3>{t("chargeDetail.allocationTitle")}</h3>
          {rows === null ? (
            <p className="panel-page-lead">{t("chargeDetail.allocationLoading")}</p>
          ) : rows.length === 0 ? (
            <p className="panel-page-lead">{t("chargeDetail.allocationEmpty")}</p>
          ) : (
            <div className="owner-table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("chargeDetail.colPaymentDate")}</th>
                    <th className="vendor-th-amount">{t("chargeDetail.colApplied")}</th>
                    <th className="vendor-th-amount">{t("chargeDetail.colRemaining")}</th>
                    <th>{t("chargeDetail.colExecutor")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a, i) => (
                    <tr key={i}>
                      <td>{fmt.dateTime(a.paymentDate)}</td>
                      <td className="vendor-amount">{number(a.allocatedAmount)}</td>
                      <td className={`vendor-amount ${a.remainingDebtAfterPayment > 0.005 ? "owner-balance-tag-debt" : "owner-balance-tag-credit"}`}>
                        {number(a.remainingDebtAfterPayment)}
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
              {t("chargeDetail.remainingDebt")}{" "}
              <strong className="owner-balance-tag-debt">{fmt.money(remaining)}</strong>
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
  const t = useTranslations("panel.sharedFinance");
  const fmt = usePanelFormat();
  const formatPeriod = useFormatPeriod();
  const [rows, setRows] = useState<PaymentAllocationDetailResponse[] | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [hasDocument, setHasDocument] = useState(false);
  const canUploadDocuments = useCanPay();
  const createdBy = useCreatedBy(accessToken, "Payment", payment.id);
  const allocationCreators = useCreatedByMap(accessToken, "PaymentAllocation");
  const number = (value: number) =>
    fmt.number(value);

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
      setDownloadError(err instanceof ApiError ? t("paymentDetail.errorStatus", { status: err.status }) : t("paymentDetail.downloadFailed"));
    } finally {
      setDownloading(false);
    }
  }

  const allocatedTotal = rows?.reduce((sum, r) => sum + r.allocatedAmount, 0) ?? 0;
  const unallocated = payment.amount - allocatedTotal;
  const status = paymentStatusFromOrdinal(payment.status);
  const method = paymentMethodFromOrdinal(payment.paymentMethod);
  // Only a payment spanning several units needs to say which one each charge
  // belongs to — skip the column entirely for a single-property/vendor payment.
  const showPropertyColumn = rows?.some((r) => r.apartmentId || r.garageId) ?? false;

  return (
    <Modal title={t("paymentDetail.title")} onClose={onClose} wide>
      <div className="transaction-document-modal">
        <section className="data-table-wrap purchase-detail-card">
          <div className="transaction-document-heading">
            <h3>{receiptNumberLabel(payment.receiptNumber) ?? t("paymentDetail.title")}</h3>
            {!hasDocument && canUploadDocuments && (
              <button type="button" className="panel-btn panel-btn-sm" disabled={downloading} onClick={handleDownload}>
                {downloading ? t("paymentDetail.downloading") : t("paymentDetail.downloadReceipt")}
              </button>
            )}
          </div>
          <dl className="purchase-meta">
            <div><dt>{t("common.date")}</dt><dd>{fmt.dateTime(payment.paymentDate)}</dd></div>
            <div><dt>{t("common.amount")}</dt><dd>{fmt.money(payment.amount)}</dd></div>
            <div><dt>{t("common.method")}</dt><dd>{t.has(`method.${method}`) ? t(`method.${method}`) : method}</dd></div>
            <div>
              <dt>{t("common.status")}</dt>
              <dd>
                <span className={`panel-role-tag ${paymentStatusTagClass(status)}`}>
                  {t.has(`status.${status}`) ? t(`status.${status}`) : status}
                </span>
              </dd>
            </div>
            {payment.notes && <div className="transaction-document-description"><dt>{t("common.note")}</dt><dd>{payment.notes}</dd></div>}
          </dl>
          {downloadError && <p className="form-error">{downloadError}</p>}
          {createdBy && (
            <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>
              {t.rich("chargeDetail.createdBy", {
                name: createdBy,
                strong: (chunks) => <strong>{chunks}</strong>,
              })}
            </p>
          )}
          {status !== "Completed" && (
            <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>{t("paymentDetail.pendingNote")}</p>
          )}
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h3>{t("paymentDetail.allocationTitle")}</h3>
          {rows === null ? (
            <p className="panel-page-lead">{t("chargeDetail.allocationLoading")}</p>
          ) : rows.length === 0 ? (
            <p className="panel-page-lead">
              {t("paymentDetail.allocationEmpty", { amount: fmt.money(payment.amount) })}
            </p>
          ) : (
            <>
              <div className="owner-table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      {showPropertyColumn && <th>{t("common.property")}</th>}
                      <th>{t("paymentDetail.colCharge")}</th>
                      <th className="vendor-th-amount">{t("paymentDetail.colAmount")}</th>
                      <th className="vendor-th-amount">{t("paymentDetail.colApplied")}</th>
                      <th className="vendor-th-amount">{t("paymentDetail.colRemaining")}</th>
                      <th>{t("chargeDetail.colExecutor")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.chargeId}>
                        {showPropertyColumn && <td><EntityLink href={propertyHref(r)}>{r.propertyLabel}</EntityLink></td>}
                        <td>{r.description ?? formatPeriod(r.period)}</td>
                        <td className="vendor-amount">{number(r.chargeAmount)}</td>
                        <td className="vendor-amount">{number(r.allocatedAmount)}</td>
                        <td className={`vendor-amount ${r.remainingDebtAfterPayment > 0.005 ? "owner-balance-tag-debt" : "owner-balance-tag-credit"}`}>
                          {number(r.remainingDebtAfterPayment)}
                        </td>
                        <td>{allocationCreators[r.id] ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {unallocated > 0.005 && (
                <p className="panel-page-lead" style={{ margin: "14px 0 0" }}>
                  {t.rich("paymentDetail.leftover", {
                    amount: fmt.money(unallocated),
                    strong: (chunks) => <strong>{chunks}</strong>,
                  })}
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
