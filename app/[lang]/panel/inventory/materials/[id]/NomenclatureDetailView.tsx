"use client";

import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ApiError } from "../../../../lib/api/client";
import {
  categoryFromOrdinal,
  getNomenclature,
  getStockByNomenclature,
  unitFromOrdinal,
  type NomenclatureResponse,
} from "../../../../lib/api/inventory";
import {
  getPurchase,
  getNomenclaturePurchaseHistory,
  purchaseStatusLabel,
  type NomenclaturePurchaseHistoryItem,
} from "../../../../lib/api/purchases-client";
import { searchTransactions, type TransactionDto } from "../../../../lib/api/inventory";
import { useUnitLabel } from "../../../shared/useUnitLabel";
import { usePanelFormat } from "../../../shared/format";
import { useErrorMessages } from "../../../shared/errors";
import { useAccessToken } from "../../../shared/hooks/useAccessToken";

export function NomenclatureDetailView({ nomenclatureId }: { nomenclatureId: string }) {
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const unitLabel = useUnitLabel();
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({
    denied: t("nomenclature.errorDenied"),
    notFound: t("nomenclature.errorNotFound"),
    statusPrefix: t("nomenclature.loadFailed"),
  });
  const authToken = useAccessToken();
  const [nomenclature, setNomenclature] = useState<NomenclatureResponse | null>(null);
  const [history, setHistory] = useState<NomenclaturePurchaseHistoryItem[] | null>(null);
  const [vendorIds, setVendorIds] = useState<Record<string, string>>({});
  const [issues, setIssues] = useState<TransactionDto[] | null>(null);
  const [stockQuantity, setStockQuantity] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function categoryLabel(ordinal: number) {
    const key = categoryFromOrdinal(ordinal);
    return t.has(`categories.${key}`) ? t(`categories.${key}`) : key;
  }

  function purchaseStatus(status: number) {
    const key = `purchaseStatus.${status}`;
    return t.has(key) ? t(key) : purchaseStatusLabel(status);
  }

  useEffect(() => {
    if (!authToken) return;
    Promise.all([
      getNomenclature(authToken, nomenclatureId),
      getNomenclaturePurchaseHistory(authToken, nomenclatureId),
      searchTransactions(authToken, { nomenclatureId, transactionType: "Issue", pageSize: 200 }),
      getStockByNomenclature(authToken, nomenclatureId).catch((err: unknown) => {
        if (err instanceof ApiError && (err.status === 400 || err.status === 404)) return null;
        throw err;
      }),
    ])
      .then(([item, purchases, issueRows, stock]) => {
        setNomenclature(item);
        setHistory(purchases);
        setIssues(issueRows);
        setStockQuantity(stock?.quantityOnHand ?? 0);
        setError(null);
      })
      .catch((err: unknown) => setError(errorMessage(err)));
  }, [authToken, nomenclatureId]);

  useEffect(() => {
    if (!authToken || !history) return;
    const purchaseIds = [...new Set(history
      .filter((entry) => !entry.vendorId && !vendorIds[entry.purchaseId])
      .map((entry) => entry.purchaseId))];
    if (purchaseIds.length === 0) return;

    Promise.all(purchaseIds.map(async (purchaseId) => {
      try {
        const purchase = await getPurchase(authToken, purchaseId);
        return [purchaseId, purchase.vendorId] as const;
      } catch {
        return null;
      }
    })).then((results) => {
      const resolved = Object.fromEntries(results.filter((item): item is NonNullable<typeof item> => item !== null));
      if (Object.keys(resolved).length) setVendorIds((current) => ({ ...current, ...resolved }));
    });
  }, [authToken, history, vendorIds]);

  if (!authToken) return null;
  if (error) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
        <Link className="panel-btn" href="/panel/inventory/materials">{t("nomenclature.backToList")}</Link>
      </div>
    );
  }
  if (!nomenclature || !history || !issues || stockQuantity === null) return <p className="panel-page-lead">{t("nomenclature.loading")}</p>;

  const lastPurchase = history[0];
  const lastVendorId = lastPurchase?.vendorId || (lastPurchase ? vendorIds[lastPurchase.purchaseId] : undefined);

  return (
    <div className="purchase-detail">
      <div className="purchase-detail-grid">
        <section className="data-table-wrap purchase-detail-card">
          <h2>{t("nomenclature.generalInfo")}</h2>
          <dl className="purchase-meta">
            <div><dt>{tc("code")}</dt><dd>{nomenclature.code}</dd></div>
            <div><dt>{t("fields.nomenclature")}</dt><dd>{nomenclature.name}</dd></div>
            <div><dt>{t("fields.category")}</dt><dd>{categoryLabel(nomenclature.category)}</dd></div>
            <div><dt>{t("fields.unit")}</dt><dd>{unitLabel(unitFromOrdinal(nomenclature.unit))}</dd></div>
            <div><dt>{t("fields.minStockFull")}</dt><dd>{nomenclature.minStockLevel == null ? tc("emptyValue") : fmt.quantity(nomenclature.minStockLevel)}</dd></div>
            <div><dt>{t("fields.onHand")}</dt><dd>{fmt.quantity(stockQuantity)}</dd></div>
            <div><dt>{tc("status")}</dt><dd>{nomenclature.isActive ? t("recordStatus.active") : t("recordStatus.inactive")}</dd></div>
            <div><dt>{t("fields.description")}</dt><dd>{nomenclature.description || tc("emptyValue")}</dd></div>
          </dl>
        </section>
        <section className="data-table-wrap purchase-detail-card">
          <h2>{t("nomenclature.lastPurchasePrice")}</h2>
          {lastPurchase ? (
            <>
              <p className="purchase-total">{fmt.money(lastPurchase.unitPrice)}</p>
              <p className="panel-page-lead">
                {lastVendorId ? (
                  <Link className="owner-link" href={`/panel/vendors/${lastVendorId}`}>
                    {lastPurchase.vendorName ?? t("fields.vendor")}
                  </Link>
                ) : lastPurchase.vendorName ?? t("nomenclature.vendorUnknown")} · {fmt.date(lastPurchase.purchaseDate)}
              </p>
            </>
          ) : (
            <p className="panel-page-lead">{t("nomenclature.noAcceptedPurchase")}</p>
          )}
        </section>
      </div>

      <section className="data-table-wrap purchase-lines">
        <h2>{t("nomenclature.previousPrices")}</h2>
        {history.length === 0 ? (
          <p className="panel-page-lead">{t("nomenclature.neverPurchased")}</p>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{tc("date")}</th>
                  <th>{t("fields.vendor")}</th>
                  <th>{t("fields.invoice")}</th>
                  <th>{tc("status")}</th>
                  <th className="vendor-th-amount">{tc("quantity")}</th>
                  <th className="vendor-th-amount">{t("fields.unitPurchasePrice")}</th>
                  <th className="vendor-th-amount">{t("fields.lineTotal")}</th>
                </tr>
              </thead>
              <tbody>
                {history.map((entry, index) => (
                  <tr key={`${entry.purchaseId}-${index}`}>
                    <td>{fmt.date(entry.purchaseDate)}</td>
                    <td>{entry.vendorId || vendorIds[entry.purchaseId] ? <Link className="owner-link" href={`/panel/vendors/${entry.vendorId || vendorIds[entry.purchaseId]}`}>{entry.vendorName ?? t("fields.vendor")}</Link> : entry.vendorName ?? tc("emptyValue")}</td>
                    <td><Link className="owner-link" href={`/panel/finance/charges/${entry.purchaseId}`}>{entry.invoiceNumber ?? t("nomenclature.viewPurchase")}</Link></td>
                    <td>{purchaseStatus(entry.status)}</td>
                    <td className="vendor-amount">{fmt.quantity(entry.quantity)}</td>
                    <td className="vendor-amount">{fmt.money(entry.unitPrice)}</td>
                    <td className="vendor-amount">{fmt.money(entry.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="data-table-wrap purchase-lines">
        <h2>{t("nomenclature.issuesTitle")}</h2>
        {issues.length === 0 ? (
          <p className="panel-page-lead">{t("nomenclature.noIssues")}</p>
        ) : (
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead><tr><th>{tc("date")}</th><th>{t("fields.material")}</th><th className="vendor-th-amount">{tc("quantity")}</th><th>{tc("notes")}</th></tr></thead>
              <tbody>{issues.map((issue) => (
                <tr key={issue.id}>
                  <td>{fmt.date(issue.transactionDate)}</td>
                  <td><Link className="owner-link" href={`/panel/inventory/materials/${issue.nomenclatureId}`}>{issue.nomenclatureName}</Link></td>
                  <td className="vendor-amount">{fmt.quantity(issue.quantity)}</td>
                  <td>{issue.notes ?? tc("emptyValue")}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
