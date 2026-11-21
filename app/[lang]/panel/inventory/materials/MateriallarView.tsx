"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../../lib/auth/roles";
import {
  NOMENCLATURE_CATEGORIES,
  NOMENCLATURE_CATEGORY_ORDER,
  UNIT_ORDER,
  UNITS,
  categoryFromOrdinal,
  createNomenclature,
  deleteNomenclature,
  getNomenclature,
  searchNomenclatures,
  unitFromOrdinal,
  updateNomenclature,
  type NomenclatureCategoryKey,
  type NomenclatureListItem,
  type NomenclatureResponse,
  type UnitKey,
} from "../../../lib/api/inventory";
import { Modal } from "../../Modal";
import {
  getNomenclaturePurchaseHistory,
  purchaseStatusLabel,
  type NomenclaturePurchaseHistoryItem,
} from "../../../lib/api/purchases-client";
import { useUnitLabel } from "../../shared/useUnitLabel";
import { usePanelFormat } from "../../shared/format";
import { useErrorMessages } from "../../shared/errors";
import { useConfirm } from "../../../components/ConfirmDialog";
import { EntityLink, entityHref } from "../../EntityLinks";
import { Pagination } from "../../shared/ui/Pagination";
import { useDebouncedValue } from "../../shared/hooks/useDebouncedValue";
import { FormActions } from "../../shared/ui/FormActions";
import { TableActions } from "../../shared/ui/TableActions";
import { StatusBadge } from "../../shared/ui/StatusBadge";

const PAGE_SIZE = 10;

export function MateriallarView() {
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const tu = useTranslations("panel.ui");
  const unitLabel = useUnitLabel();
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const confirm = useConfirm();
  const canManage = useCanDoEverything();
  const [items, setItems] = useState<NomenclatureListItem[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<NomenclatureResponse | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [historyItem, setHistoryItem] = useState<NomenclatureListItem | null>(null);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

  // A new search term restarts pagination from the first page.
  const filterSignature = JSON.stringify(searchTerm);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    searchNomenclatures(auth.accessToken, {
      searchTerm: searchTerm || undefined,
      sortCriteria: { columnName: "Code", direction: 0 },
      // Warehouse nomenklatura axtarışı səhifəni 1-dən sayır (digər modullardan fərqli olaraq 0-dan yox).
      page: pageNumber,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setItems(res.nomenclatures);
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, searchTerm, pageNumber, reloadKey]);

  if (auth.status !== "authenticated") return null;

  const accessToken = auth.accessToken;
  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  function categoryLabel(ordinal: number) {
    const key = categoryFromOrdinal(ordinal);
    return t.has(`categories.${key}`) ? t(`categories.${key}`) : key;
  }

  async function handleEdit(item: NomenclatureListItem) {
    setWorkingId(item.id);
    setError(null);
    try {
      // The list DTO is light (no description/min stock), so load the full record.
      setEditing(await getNomenclature(accessToken, item.id));
      setFormOpen(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  async function handleDelete(item: NomenclatureListItem) {
    if (!(await confirm(t("materials.deleteConfirm", { name: item.name })))) return;
    setWorkingId(item.id);
    setError(null);
    try {
      await deleteNomenclature(accessToken, item.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorkingId(null);
    }
  }

  if (error && !items) {
    return (
      <div className="panel-denied">
        <h2>{tc("loadFailed")}</h2>
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("materials.searchPlaceholder")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        {canManage && (
          <button
            type="button"
            className="panel-btn panel-btn-primary"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            {t("actions.newMaterial")}
          </button>
        )}
      </div>

      {error && (
        <p className="ledger-alert" role="alert">
          {error}
        </p>
      )}

      {!items ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="data-table-wrap">
          <div className="vendor-head">
            <h3>{t("materials.registerTitle")}</h3>
            <span className="vendor-count">{t("materials.count", { count: totalCount })}</span>
          </div>
          <div className="owner-table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{tc("code")}</th>
                  <th>{tc("name")}</th>
                  <th>{t("fields.category")}</th>
                  <th>{t("fields.unit")}</th>
                  <th>{tc("status")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6}>{t("materials.noResults")}</td>
                  </tr>
                )}
                {items.map((item) => (
                  <tr key={item.id}>
                    <td><EntityLink href={entityHref.nomenclature(item.id)}>{item.code}</EntityLink></td>
                    <td className="vendor-cell-vendor">
                      <Link className="owner-link" href={`/panel/inventory/materials/${item.id}`}>
                        {item.name}
                      </Link>
                      {item.description && (
                        <span className="vendor-cell-sub">{item.description}</span>
                      )}
                    </td>
                    <td>{categoryLabel(item.category)}</td>
                    <td>{unitLabel(unitFromOrdinal(item.unit))}</td>
                    <td>
                      <StatusBadge status={item.isActive ? "active" : "suspended"}>
                        {item.isActive ? t("recordStatus.active") : t("recordStatus.inactive")}
                      </StatusBadge>
                    </td>
                    <td>
                      {canManage && (
                        <TableActions>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm"
                            disabled={workingId === item.id}
                            onClick={() => setHistoryItem(item)}
                          >
                            {t("materials.purchaseHistory")}
                          </button>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm"
                            disabled={workingId === item.id}
                            onClick={() => handleEdit(item)}
                          >
                            {tc("edit")}
                          </button>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            disabled={workingId === item.id}
                            onClick={() => handleDelete(item)}
                          >
                            {tc("delete")}
                          </button>
                        </TableActions>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={pageNumber}
            pageCount={pageCount}
            onChange={setPageNumber}
            label={tu("pageOf", { page: pageNumber, pages: pageCount })}
          />
        </div>
      )}

      {formOpen && (
        <NomenclatureFormModal
          nomenclature={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={() => {
            setFormOpen(false);
            setEditing(null);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
      {historyItem && (
        <NomenclaturePurchaseHistoryModal
          nomenclature={historyItem}
          accessToken={accessToken}
          onClose={() => setHistoryItem(null)}
        />
      )}
    </div>
  );
}

function NomenclaturePurchaseHistoryModal({
  nomenclature,
  accessToken,
  onClose,
}: {
  nomenclature: NomenclatureListItem;
  accessToken: string;
  onClose: () => void;
}) {
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const [history, setHistory] = useState<NomenclaturePurchaseHistoryItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getNomenclaturePurchaseHistory(accessToken, nomenclature.id)
      .then(setHistory)
      .catch((err) => setError(errorMessage(err)));
  }, [accessToken, nomenclature.id]);

  function purchaseStatus(entryStatus: number) {
    const key = `purchaseStatus.${entryStatus}`;
    return t.has(key) ? t(key) : purchaseStatusLabel(entryStatus);
  }

  return (
    <Modal title={t("materials.historyTitle", { name: nomenclature.name })} onClose={onClose} wide>
      {error && <p className="form-error">{error}</p>}
      {!history && !error && <p className="panel-page-lead">{tc("loading")}</p>}
      {history && history.length === 0 && <p>{t("materials.historyEmpty")}</p>}
      {history && history.length > 0 && (
        <div className="owner-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{tc("date")}</th>
                <th>{t("fields.vendor")}</th>
                <th>{t("fields.invoice")}</th>
                <th>{tc("status")}</th>
                <th className="vendor-th-amount">{tc("quantity")}</th>
                <th className="vendor-th-amount">{t("fields.purchasePrice")}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry, index) => (
                <tr key={`${entry.purchaseId}-${index}`}>
                  <td>{fmt.dateTime(entry.purchaseDate)}</td>
                  <td><EntityLink href={entityHref.vendor(entry.vendorId)}>{entry.vendorName}</EntityLink></td>
                  <td><EntityLink href={entityHref.purchase(entry.purchaseId)}>{entry.invoiceNumber ?? t("materials.viewInvoice")}</EntityLink></td>
                  <td>{purchaseStatus(entry.status)}</td>
                  <td className="vendor-amount">{fmt.quantity(entry.quantity)}</td>
                  <td className="vendor-amount">{fmt.money(entry.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

function NomenclatureFormModal({
  nomenclature,
  onClose,
  onSaved,
}: {
  /** null → yeni material, əks halda redaktə. */
  nomenclature: NomenclatureResponse | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const unitLabel = useUnitLabel();
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const [code, setCode] = useState(nomenclature?.code ?? "");
  const [name, setName] = useState(nomenclature?.name ?? "");
  const [description, setDescription] = useState(nomenclature?.description ?? "");
  const [category, setCategory] = useState<NomenclatureCategoryKey>(
    nomenclature ? categoryFromOrdinal(nomenclature.category) : "Material",
  );
  const [unit, setUnit] = useState<UnitKey>(
    nomenclature ? unitFromOrdinal(nomenclature.unit) : "Piece",
  );
  const [minStockLevel, setMinStockLevel] = useState(
    nomenclature?.minStockLevel != null ? String(nomenclature.minStockLevel) : "",
  );
  const [isActive, setIsActive] = useState(nomenclature?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const minLevel = minStockLevel.trim() === "" ? null : Number(minStockLevel);
    if (minLevel != null && (Number.isNaN(minLevel) || minLevel < 0)) {
      setError(t("materials.minStockNegative"));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (nomenclature) {
        await updateNomenclature(accessToken, nomenclature.id, {
          name,
          description: description || null,
          category,
          unit,
          minStockLevel: minLevel,
        });
      } else {
        await createNomenclature(accessToken, {
          code,
          name,
          description: description || null,
          category,
          unit,
          minStockLevel: minLevel,
          isActive,
        });
      }
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={nomenclature ? t("materials.formEdit") : t("materials.formNew")}
      onClose={onClose}
      wide
    >
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="nom-code">{tc("code")}</label>
            <input
              id="nom-code"
              required={!nomenclature}
              disabled={!!nomenclature}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="nom-name">{tc("name")}</label>
            <input id="nom-name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="nom-category">{t("fields.category")}</label>
            <select
              id="nom-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as NomenclatureCategoryKey)}
            >
              {NOMENCLATURE_CATEGORY_ORDER.map((key) => (
                <option key={key} value={key}>
                  {t.has(`categories.${key}`) ? t(`categories.${key}`) : key} ({NOMENCLATURE_CATEGORIES[key]})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="nom-unit">{t("fields.unit")}</label>
            <select id="nom-unit" value={unit} onChange={(e) => setUnit(e.target.value as UnitKey)}>
              {UNIT_ORDER.map((key) => (
                <option key={key} value={key}>
                  {unitLabel(key)} ({UNITS[key]})
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="nom-min">{t("fields.minStockFull")}</label>
            <input
              id="nom-min"
              type="number"
              min={0}
              step="0.01"
              value={minStockLevel}
              onChange={(e) => setMinStockLevel(e.target.value)}
            />
          </div>
          {!nomenclature && (
            <div className="form-field">
              <label htmlFor="nom-active">{tc("status")}</label>
              <select
                id="nom-active"
                value={isActive ? "active" : "inactive"}
                onChange={(e) => setIsActive(e.target.value === "active")}
              >
                <option value="active">{t("recordStatus.active")}</option>
                <option value="inactive">{t("recordStatus.inactive")}</option>
              </select>
            </div>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="nom-description">{t("fields.description")}</label>
          <textarea
            id="nom-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <FormActions onCancel={onClose} saving={saving} submitLabel={nomenclature ? tc("save") : tc("create")} />
      </form>
    </Modal>
  );
}
