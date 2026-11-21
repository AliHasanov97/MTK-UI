"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { getPurchase } from "../../lib/api/purchases-client";
import { useAuth } from "../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../lib/auth/roles";
import {
  NOMENCLATURE_CATEGORY_LABELS,
  categoryFromOrdinal,
  getAllStock,
  getIssue,
  recordIssue,
  searchNomenclatures,
  searchTransactions,
  unitFromOrdinal,
  type NomenclatureListItem,
  type TransactionDto,
  type TransactionTypeKey,
} from "../../lib/api/inventory";
import { Modal } from "../Modal";
import { useUnitLabel } from "../shared/useUnitLabel";
import { usePanelFormat } from "../shared/format";
import { useErrorMessages } from "../shared/errors";
import { EntityLink, entityHref } from "../EntityLinks";
import { Pagination } from "../shared/ui/Pagination";
import { FormActions } from "../shared/ui/FormActions";

const PAGE_SIZE = 10;
// The transaction search returns no total count and has no text search, so every
// row of the type is loaded once; search and pagination run client-side.
const FETCH_SIZE = 1000;

function isThisMonth(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}

/**
 * Daxilolma və çıxarış eyni cədvəli paylaşır — yalnız başlıq və (qəbulda) qaimə,
 * vahid qiymət/ümumi sütunları fərqlənir.
 *
 * Daxilolma **yalnız oxunur**: məhsullar Payments modulundaki alışlarda alınır və
 * orada qəbul edilir, anbara isə GoodsReceivedIntegrationEvent ilə düşür. Çıxarış
 * isə yenə buradan yaradılır.
 */
export function MovementView({
  transactionType,
  disableCreate = false,
}: {
  transactionType: TransactionTypeKey;
  disableCreate?: boolean;
}) {
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const tu = useTranslations("panel.ui");
  const unitLabel = useUnitLabel();
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const router = useRouter();
  const canManage = useCanDoEverything();
  const isReceipt = transactionType === "Receipt";
  const canCreate = canManage && !isReceipt && !disableCreate;

  const [rows, setRows] = useState<TransactionDto[] | null>(null);
  const [nomenclatures, setNomenclatures] = useState<NomenclatureListItem[]>([]);
  const [stockOnHand, setStockOnHand] = useState<Map<string, number>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [invoiceNumbers, setInvoiceNumbers] = useState<Record<string, string | null>>({});
  const [issueNumbers, setIssueNumbers] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    searchTransactions(auth.accessToken, { transactionType, pageSize: FETCH_SIZE })
      .then((res) => {
        setRows(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, transactionType, reloadKey]);

  // Materials give the code, category and unit for each row (and feed the issue
  // form's picker); stock gives the current quantity on hand.
  useEffect(() => {
    if (auth.status !== "authenticated") return;
    searchNomenclatures(auth.accessToken, {
      sortCriteria: { columnName: "Code", direction: 0 },
      pageSize: 500,
    })
      .then((res) => setNomenclatures(res.nomenclatures))
      .catch(() => {
        /* rows still render without the extra material columns */
      });
  }, [auth]);

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    getAllStock(auth.accessToken, 1, FETCH_SIZE)
      .then((res) => setStockOnHand(new Map(res.map((s) => [s.nomenclatureId, s.quantityOnHand]))))
      .catch(() => {
        /* the stock column falls back to "—" */
      });
  }, [auth, reloadKey]);

  // A new search term restarts pagination from the first page.
  const [prevSearch, setPrevSearch] = useState(search);
  if (search !== prevSearch) {
    setPrevSearch(search);
    setPageNumber(1);
  }

  const nomenclatureById = new Map(nomenclatures.map((n) => [n.id, n]));
  const term = search.trim().toLowerCase();
  function categoryLabel(ordinal: number) {
    const key = categoryFromOrdinal(ordinal);
    return t.has(`categories.${key}`) ? t(`categories.${key}`) : NOMENCLATURE_CATEGORY_LABELS[key];
  }
  const visible = (rows ?? []).filter((r) => {
    if (!term) return true;
    const n = nomenclatureById.get(r.nomenclatureId);
    const category = n ? categoryLabel(n.category) : "";
    const invoice = r.referenceId ? (invoiceNumbers[r.referenceId] ?? "") : "";
    return `${n?.code ?? ""} ${r.nomenclatureName} ${category} ${invoice} ${r.notes ?? ""}`
      .toLowerCase()
      .includes(term);
  });

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(pageNumber, pageCount);
  const pageRows = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Invoice numbers are looked up only for the receipts on the visible page.
  useEffect(() => {
    if (!isReceipt || auth.status !== "authenticated" || pageRows.length === 0) return;
    const purchaseIds = [...new Set(pageRows.flatMap((row) => (row.referenceId ? [row.referenceId] : [])))]
      .filter((id) => !(id in invoiceNumbers));
    if (purchaseIds.length === 0) return;
    Promise.all(purchaseIds.map(async (id) => {
      try {
        const purchase = await getPurchase(auth.accessToken, id);
        return [id, purchase.invoiceNumber] as const;
      } catch {
        return [id, null] as const;
      }
    })).then((entries) => setInvoiceNumbers((current) => ({ ...current, ...Object.fromEntries(entries) })));
  }, [auth, isReceipt, pageRows, invoiceNumbers]);

  // Issue document numbers are looked up only for the issues on the visible page.
  useEffect(() => {
    if (isReceipt || auth.status !== "authenticated" || pageRows.length === 0) return;
    const issueIds = [...new Set(pageRows.flatMap((row) =>
      (row.referenceType === "WarehouseIssue" && row.referenceId ? [row.referenceId] : []),
    ))].filter((id) => !(id in issueNumbers));
    if (issueIds.length === 0) return;
    Promise.all(issueIds.map(async (id) => {
      try {
        const issue = await getIssue(auth.accessToken, id);
        return [id, issue.issueNumber] as const;
      } catch {
        return [id, null] as const;
      }
    })).then((entries) => setIssueNumbers((current) => ({ ...current, ...Object.fromEntries(entries) })));
  }, [auth, isReceipt, pageRows, issueNumbers]);

  if (auth.status !== "authenticated") return null;

  if (error && !rows) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  const allRows = rows ?? [];
  const monthRows = allRows.filter((r) => isThisMonth(r.transactionDate));
  const materialCount = new Set(allRows.map((r) => r.nomenclatureId)).size;
  const receiptTotal = allRows.reduce((sum, r) => sum + (r.unitPrice ?? 0) * r.quantity, 0);
  const columnCount = isReceipt ? 9 : 7;

  return (
    <div>
      <div className="ledger-stats">
        <article className="ledger-stat ledger-stat-in">
          <span className="ledger-stat-label">{isReceipt ? t("movement.typeReceipt") : t("movement.typeIssue")}</span>
          <strong className="ledger-value-in">{rows ? allRows.length : "…"}</strong>
          <span className="ledger-stat-caption">{t("movement.totalEntries")}</span>
        </article>
        <article className="ledger-stat ledger-stat-net">
          <span className="ledger-stat-label">{t("movement.thisMonth")}</span>
          <strong className="ledger-value-in">{rows ? monthRows.length : "…"}</strong>
          <span className="ledger-stat-caption">
            {rows ? t("movement.materialKinds", { count: new Set(monthRows.map((r) => r.nomenclatureId)).size }) : " "}
          </span>
        </article>
        <article className="ledger-stat ledger-stat-out">
          <span className="ledger-stat-label">{isReceipt ? t("movement.totalAmount") : t("movement.materialKindLabel")}</span>
          <strong className="ledger-value-in">
            {rows ? (isReceipt ? fmt.money(receiptTotal) : materialCount) : "…"}
          </strong>
          <span className="ledger-stat-caption">
            {isReceipt ? t("movement.materialKinds", { count: materialCount }) : t("movement.distinctIssued")}
          </span>
        </article>
      </div>

      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={isReceipt ? t("movement.searchReceipt") : t("movement.searchIssue")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {canCreate && (
          <button
            type="button"
            className="panel-btn panel-btn-primary"
            onClick={() => setFormOpen(true)}
          >
            {t("actions.newIssue")}
          </button>
        )}
      </div>

      {notice && (
        <p className="ledger-alert" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {!rows ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="data-table-wrap">
          <div className="vendor-head">
            <h3>{isReceipt ? t("movement.receiptsTitle") : t("movement.issuesTitle")}</h3>
            <span className="vendor-count">{t("movement.visibleCount", { count: visible.length })}</span>
          </div>
          <div className="owner-table-scroll">
            <table className={`data-table movement-table${isReceipt ? " movement-receipts" : ""}`}>
              <thead>
                <tr>
                  <th>{tc("date")}</th>
                  <th>{tc("code")}</th>
                  <th>{t("fields.material")}</th>
                  {isReceipt && <th>{t("fields.invoice")}</th>}
                  {!isReceipt && <th>{t("fields.document")}</th>}
                  <th className="vendor-th-amount">{tc("quantity")}</th>
                  {isReceipt && <th className="vendor-th-amount">{tc("unitPrice")}</th>}
                  {isReceipt && <th className="vendor-th-amount">{t("fields.total")}</th>}
                  <th className="vendor-th-amount">{t("fields.currentStock")}</th>
                  <th>{tc("notes")}</th>
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={columnCount}>
                      {allRows.length === 0
                        ? isReceipt
                          ? t("movement.emptyReceipts")
                          : t("movement.emptyIssues")
                        : tc("noResults")}
                    </td>
                  </tr>
                )}
                {pageRows.map((r) => {
                  const n = nomenclatureById.get(r.nomenclatureId);
                  const unit = n ? unitLabel(unitFromOrdinal(n.unit)) : "";
                  const onHand = stockOnHand.get(r.nomenclatureId);
                  return (
                    <tr key={r.id} className="data-table-row-clickable" onClick={() => router.push(`/panel/inventory/materials/${r.nomenclatureId}`)}>
                      <td>{fmt.dateTime(r.transactionDate)}</td>
                      <td><EntityLink href={entityHref.nomenclature(r.nomenclatureId)}>{n?.code}</EntityLink></td>
                      <td className="vendor-cell-vendor">
                        <Link className="owner-link" href={`/panel/inventory/materials/${r.nomenclatureId}`} onClick={(event) => event.stopPropagation()}>{r.nomenclatureName}</Link>
                        {n && <span className="vendor-cell-sub">{categoryLabel(n.category)}</span>}
                      </td>
                      {isReceipt && <td>{r.referenceId ? <Link className="owner-link" href={`/panel/finance/charges/${r.referenceId}`} onClick={(event) => event.stopPropagation()}>{invoiceNumbers[r.referenceId] ?? t("movement.viewInvoice")}</Link> : tc("emptyValue")}</td>}
                      {!isReceipt && (
                        <td>
                          {r.referenceType === "WarehouseIssue" && r.referenceId ? (
                            <Link
                              className="owner-link"
                              href={`/panel/inventory/issues/${r.referenceId}`}
                              onClick={(event) => event.stopPropagation()}
                            >
                              {issueNumbers[r.referenceId] ?? t("movement.viewDocument")}
                            </Link>
                          ) : (
                            tc("emptyValue")
                          )}
                        </td>
                      )}
                      <td className="vendor-amount">
                        <strong>{fmt.quantity(r.quantity)}</strong> {unit}
                      </td>
                      {isReceipt && (
                        <td className="vendor-amount">
                          {r.unitPrice != null ? fmt.money(r.unitPrice) : tc("emptyValue")}
                        </td>
                      )}
                      {isReceipt && (
                        <td className="vendor-amount">
                          {r.unitPrice != null ? fmt.money(r.unitPrice * r.quantity) : tc("emptyValue")}
                        </td>
                      )}
                      <td className="vendor-amount">
                        {onHand != null ? `${fmt.quantity(onHand)} ${unit}` : tc("emptyValue")}
                      </td>
                      <td className="ledger-cell-note">{r.notes ?? tc("emptyValue")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {visible.length > 0 && (
            <Pagination
              page={currentPage}
              pageCount={pageCount}
              onChange={setPageNumber}
              label={tu("pageOf", { page: currentPage, pages: pageCount })}
            />
          )}
        </div>
      )}

      {formOpen && !isReceipt && (
        <IssueFormModal
          nomenclatures={nomenclatures}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            setNotice(t("movement.issueRecorded"));
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}

function IssueFormModal({
  nomenclatures,
  onClose,
  onSaved,
}: {
  nomenclatures: NomenclatureListItem[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const [nomenclatureId, setNomenclatureId] = useState(nomenclatures[0]?.id ?? "");
  const [quantity, setQuantity] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nomenclatureId) {
      setError(t("movement.materialRequired"));
      return;
    }
    const qty = Number(quantity);
    if (Number.isNaN(qty) || qty <= 0) {
      setError(t("movement.quantityPositive"));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await recordIssue(accessToken, {
        nomenclatureId,
        quantity: qty,
        notes: notes || null,
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("movement.newIssue")} onClose={onClose} wide>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="mov-nomenclature">{t("fields.material")}</label>
          <select
            id="mov-nomenclature"
            required
            value={nomenclatureId}
            onChange={(e) => setNomenclatureId(e.target.value)}
          >
            {nomenclatures.length === 0 && <option value="">{t("movement.noMaterials")}</option>}
            {nomenclatures.map((n) => (
              <option key={n.id} value={n.id}>
                {n.code} — {n.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="mov-quantity">{tc("quantity")}</label>
          <input
            id="mov-quantity"
            type="number"
            min={0.01}
            step="0.01"
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="mov-notes">{tc("notes")}</label>
          <textarea
            id="mov-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel={t("actions.record")} />
      </form>
    </Modal>
  );
}
