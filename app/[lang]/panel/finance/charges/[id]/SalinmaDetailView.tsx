"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  cancelPurchase,
  getPurchase,
  exportPurchasePdf,
  receivePurchase,
  type PurchaseResponse,
} from "../../../../lib/api/purchases-client";
import { saveBlobAsFile } from "../../../../lib/api/client";
import { useAuth } from "../../../../lib/auth/AuthContext";
import { hasAnyRole, ROLES } from "../../../../lib/auth/roleConstants";
import { SignedDocumentsPanel } from "../../../SignedDocuments";
import { CreatePurchaseModal } from "../CreatePurchaseModal";
import { useConfirm } from "../../../../components/ConfirmDialog";
import { EntityLink, entityHref } from "../../../EntityLinks";
import { useErrorMessages } from "../../../shared/errors";
import { usePanelFormat } from "../../../shared/format";

export function SalinmaDetailView({ purchaseId }: { purchaseId: string }) {
  const t = useTranslations("panel.finance.purchases");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({
    denied: t("detail.errors.denied"),
    notFound: t("detail.errors.notFound"),
    statusPrefix: t("detail.errors.loadFailed"),
  });
  const auth = useAuth();
  const confirm = useConfirm();
  const [purchase, setPurchase] = useState<PurchaseResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [receiving, setReceiving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    getPurchase(auth.accessToken, purchaseId)
      .then((result) => {
        setPurchase(result);
        setError(null);
      })
      .catch((err: unknown) => setError(errorMessage(err)));
  }, [auth, purchaseId, errorMessage]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;
  const canReceive = hasAnyRole(auth.user.roles, [ROLES.ADMIN, ROLES.BUILDING_MANAGER]);
  const canUploadDocuments = hasAnyRole(auth.user.roles, [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT]);

  const statusLabel = (status: number) =>
    t.has(`purchaseStatus.${status}`) ? t(`purchaseStatus.${status}`) : t("purchaseStatusUnknown");

  async function handleReceive() {
    setReceiving(true);
    setError(null);
    setNotice(null);
    try {
      await receivePurchase(accessToken, purchaseId);
      const updatedPurchase = await getPurchase(accessToken, purchaseId);
      setPurchase(updatedPurchase);
      setNotice(t("detail.notices.received"));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setReceiving(false);
    }
  }

  async function handleCancel() {
    if (!(await confirm(t("cancelConfirm")))) return;
    setCancelling(true);
    setError(null);
    setNotice(null);
    try {
      await cancelPurchase(accessToken, purchaseId);
      setPurchase(await getPurchase(accessToken, purchaseId));
      setNotice(t("detail.notices.cancelled"));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCancelling(false);
    }
  }

  async function reloadPurchase() {
    const updatedPurchase = await getPurchase(accessToken, purchaseId);
    setPurchase(updatedPurchase);
  }

  async function handleExportPdf() {
    setExportingPdf(true);
    setError(null);
    try {
      const { blob, fileName } = await exportPurchasePdf(accessToken, purchaseId);
      saveBlobAsFile(blob, fileName);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setExportingPdf(false);
    }
  }

  if (error) {
    return (
      <div className="panel-denied">
        <h2>{t("detail.errors.title")}</h2>
        <p>{error}</p>
        <Link className="panel-btn" href="/panel/finance/charges">{t("detail.backToList")}</Link>
      </div>
    );
  }
  if (!purchase) return <p className="panel-page-lead">{t("detail.loading")}</p>;

  return (
    <div className="purchase-detail">
      {notice && <p className="ledger-alert" role="status">{notice}</p>}
      {canUploadDocuments && (
        <div className="form-actions purchase-receive-actions">
          <button type="button" className="panel-btn panel-btn-primary" onClick={handleExportPdf} disabled={exportingPdf}>
            {exportingPdf ? t("detail.pdfPreparing") : t("detail.downloadPdf")}
          </button>
        </div>
      )}
      {canReceive && purchase.status === 0 && (
        <div className="form-actions purchase-receive-actions">
          <button
            type="button"
            className="panel-btn"
            onClick={() => setEditOpen(true)}
            disabled={receiving || cancelling}
          >
            {tc("edit")}
          </button>
          <button
            type="button"
            className="panel-btn panel-btn-danger"
            onClick={handleCancel}
            disabled={receiving || cancelling}
          >
            {cancelling ? t("cancelling") : t("detail.cancelPurchase")}
          </button>
          <button
            type="button"
            className="panel-btn panel-btn-primary"
            onClick={handleReceive}
            disabled={receiving || !purchase.lines?.length}
          >
            {receiving ? t("detail.receiving") : t("detail.receive")}
          </button>
        </div>
      )}
      <div className="purchase-detail-grid">
        <section className="data-table-wrap purchase-detail-card">
          <h2>{t("detail.generalInfo")}</h2>
          <dl className="purchase-meta">
            <div><dt>{t("detail.invoiceNumber")}</dt><dd>{purchase.invoiceNumber || tc("emptyValue")}</dd></div>
            <div><dt>{t("modal.vendor")}</dt><dd><EntityLink href={entityHref.vendor(purchase.vendorId)}>{purchase.vendorName}</EntityLink></dd></div>
            <div><dt>{t("modal.purchaseDate")}</dt><dd>{fmt.date(purchase.purchaseDate)}</dd></div>
            <div><dt>{t("colReceived")}</dt><dd>{fmt.date(purchase.receivedOnUtc)}</dd></div>
            <div><dt>{tc("status")}</dt><dd>{statusLabel(purchase.status)}</dd></div>
            <div><dt>{t("modal.note")}</dt><dd>{purchase.note || tc("emptyValue")}</dd></div>
          </dl>
        </section>

        <section className="data-table-wrap purchase-detail-card">
          <h2>{t("detail.totalAmount")}</h2>
          <p className="purchase-total">{fmt.money(purchase.totalAmount)}</p>
        </section>
      </div>

      <section className="data-table-wrap purchase-lines">
        <h2>{t("detail.lines")}</h2>
        {!purchase.lines?.length ? (
          <p className="panel-page-lead">{t("detail.noLines")}</p>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr><th>{t("detail.colMaterial")}</th><th className="vendor-th-amount">{t("modal.colQuantity")}</th><th className="vendor-th-amount">{t("modal.colUnitPrice")}</th><th className="vendor-th-amount">{t("modal.colAmount")}</th></tr>
              </thead>
              <tbody>
                {purchase.lines.map((line, index) => (
                  <tr key={line.id || `${line.nomenclatureId}-${index}`}>
                    <td><EntityLink href={entityHref.nomenclature(line.nomenclatureId)}>{line.nomenclatureName}</EntityLink>{line.nomenclatureCode ? <span className="vendor-cell-sub">{line.nomenclatureCode}</span> : null}</td>
                    <td className="vendor-amount">{fmt.quantity(line.quantity)}</td>
                    <td className="vendor-amount">{fmt.money(line.unitPrice)}</td>
                    <td className="vendor-amount">{fmt.money(line.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="data-table-wrap purchase-detail-card">
        <SignedDocumentsPanel
          accessToken={accessToken}
          target={{ purchaseId }}
          canUpload={canUploadDocuments}
        />
      </section>
      {editOpen && (
        <CreatePurchaseModal
          purchase={purchase}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            setEditOpen(false);
            setNotice(t("detail.notices.updated"));
            void reloadPurchase();
          }}
        />
      )}
    </div>
  );
}
