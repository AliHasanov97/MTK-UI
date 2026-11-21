"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { createPortal } from "react-dom";
import {
  getAllStock,
  searchNomenclatures,
  unitFromOrdinal,
  type NomenclatureListItem,
} from "../../../lib/api/inventory";
import {
  createPurchase,
  updatePurchase,
  type CreatePurchaseRequest,
  type PurchaseResponse,
} from "../../../lib/api/purchases-client";
import { searchVendors, type VendorListResult } from "../../../lib/api/vendors";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import {
  BulkNomenclaturePicker,
  type BulkNomenclatureLine,
} from "../../BulkNomenclaturePicker";
import { useErrorMessages } from "../../shared/errors";
import { usePanelFormat } from "../../shared/format";
import { useAccessToken } from "../../shared/hooks/useAccessToken";
import { useUnitLabel } from "../../shared/useUnitLabel";

export function CreatePurchaseModal({
  purchase,
  onClose,
  onSaved,
}: {
  purchase?: PurchaseResponse;
  onClose: () => void;
  onSaved: (purchaseId: string) => void;
}) {
  const t = useTranslations("panel.finance.purchases");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages();
  const fmt = usePanelFormat();
  const unitLabel = useUnitLabel();
  const authToken = useAccessToken();
  const [vendors, setVendors] = useState<VendorListResult[] | null>(purchase ? [] : null);
  const [nomenclatures, setNomenclatures] = useState<NomenclatureListItem[] | null>(null);
  const [stock, setStock] = useState<Record<string, number>>({});
  const [vendorId, setVendorId] = useState(purchase?.vendorId ?? "");
  const [purchaseDate, setPurchaseDate] = useState(
    () => purchase?.purchaseDate.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
  );
  const [note, setNote] = useState(purchase?.note ?? "");
  const [lines, setLines] = useState<BulkNomenclatureLine[]>(() =>
    purchase?.lines?.map((line) => ({
      nomenclatureId: line.nomenclatureId,
      name: line.nomenclatureName ?? "",
      code: line.nomenclatureCode ?? "",
      unit: null,
      quantity: String(line.quantity),
      unitPrice: String(line.unitPrice),
      notes: "",
    })) ?? [],
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authToken) return;

    if (!purchase) {
      searchVendors(authToken, { pageSize: 200 })
        .then((result) => setVendors(result.vendors.filter((vendor) => vendor.isActive)))
        .catch((err: unknown) => setError(errorMessage(err)));
    }

    searchNomenclatures(authToken, { pageSize: 500 })
      .then((result) => setNomenclatures(result.nomenclatures.filter((item) => item.isActive)))
      .catch((err: unknown) => setError(errorMessage(err)));

    getAllStock(authToken, 1, 500)
      .then((items) =>
        setStock(Object.fromEntries(items.map((item) => [item.nomenclatureId, item.quantityOnHand]))),
      )
      .catch(() => setStock({}));
  }, [authToken, purchase, errorMessage]);

  if (!authToken) return null;
  const accessToken = authToken;
  const nomenclatureById = new Map((nomenclatures ?? []).map((item) => [item.id, item]));
  const total = lines.reduce((sum, line) => {
    const quantity = Number(line.quantity);
    const unitPrice = Number(line.unitPrice);
    return sum + (Number.isFinite(quantity * unitPrice) ? quantity * unitPrice : 0);
  }, 0);

  function updateLine(index: number, patch: Partial<BulkNomenclatureLine>) {
    setLines((current) => current.map((line, lineIndex) =>
      lineIndex === index ? { ...line, ...patch } : line,
    ));
  }

  function lineName(line: BulkNomenclatureLine) {
    return line.name || nomenclatureById.get(line.nomenclatureId)?.name || tc("emptyValue");
  }

  function lineCode(line: BulkNomenclatureLine) {
    return line.code || nomenclatureById.get(line.nomenclatureId)?.code || "";
  }

  function lineUnit(line: BulkNomenclatureLine) {
    const unit = line.unit ?? nomenclatureById.get(line.nomenclatureId)?.unit ?? null;
    return unit === null ? tc("emptyValue") : unitLabel(unitFromOrdinal(unit));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!vendorId) {
      setError(t("errors.vendorRequired"));
      return;
    }
    if (!purchaseDate) {
      setError(t("errors.dateRequired"));
      return;
    }
    if (lines.length === 0) {
      setError(t("errors.linesRequired"));
      return;
    }

    const requestLines = lines.map((line) => ({
      nomenclatureId: line.nomenclatureId,
      quantity: Number(line.quantity),
      unitPrice: Number(line.unitPrice),
    }));
    if (requestLines.some((line) =>
      !line.nomenclatureId ||
      !Number.isFinite(line.quantity) ||
      line.quantity <= 0 ||
      !Number.isFinite(line.unitPrice) ||
      line.unitPrice < 0,
    )) {
      setError(t("errors.lineInvalid"));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const request: CreatePurchaseRequest = {
        vendorId,
        purchaseDate,
        note: note.trim() || null,
        lines: requestLines,
      };
      if (purchase) {
        await updatePurchase(accessToken, purchase.id, request);
        onSaved(purchase.id);
      } else {
        const purchaseId = await createPurchase(accessToken, request);
        onSaved(purchaseId);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={purchase ? t("modal.titleEdit") : t("modal.titleNew")}
      onClose={onClose}
      wide
    >
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error" role="alert">{error}</p>}

        {purchase ? (
          <div className="form-field">
            <label>{t("modal.vendor")}</label>
            <div className="purchase-vendor-readonly">{purchase.vendorName ?? tc("emptyValue")}</div>
          </div>
        ) : (
          <div className="form-field">
            <label htmlFor="purchase-vendor">{t("modal.vendor")}</label>
            {vendors === null ? (
              <p className="panel-page-lead">{t("modal.vendorsLoading")}</p>
            ) : vendors.length === 0 ? (
              <p className="panel-page-lead">
                {t("modal.noActiveVendors")}
              </p>
            ) : (
              <select
                id="purchase-vendor"
                required
                value={vendorId}
                onChange={(event) => setVendorId(event.target.value)}
              >
                <option value="">{t("modal.vendorPlaceholder")}</option>
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                ))}
              </select>
            )}
          </div>
        )}

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="purchase-date">{t("modal.purchaseDate")}</label>
            <DateInput
              id="purchase-date"
              required
              value={purchaseDate}
              onChange={(event) => setPurchaseDate(event.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="purchase-note">{t("modal.note")}</label>
          <textarea id="purchase-note" rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
        </div>

        <section className="purchase-entry-lines" aria-label={t("modal.linesAria")}>
          <div className="form-section-head">
            <div>
              <h3>{t("modal.linesTitle")}</h3>
              <p className="panel-page-lead">
                {t("modal.linesHint")}
              </p>
            </div>
            <button
              type="button"
              className="panel-btn panel-btn-sm"
              disabled={!nomenclatures}
              onClick={() => setPickerOpen(true)}
            >
              {t("modal.addNomenclature")}
            </button>
          </div>

          {nomenclatures === null ? (
            <p className="panel-page-lead">{t("modal.nomenclaturesLoading")}</p>
          ) : (
            <div className="purchase-entry-table-wrap">
              <table className="data-table purchase-entry-table">
                <thead>
                  <tr>
                    <th>{t("modal.colNomenclature")}</th>
                    <th>{t("modal.colUnit")}</th>
                    <th className="vendor-th-amount">{t("modal.colQuantity")}</th>
                    <th className="vendor-th-amount">{t("modal.colUnitPrice")}</th>
                    <th className="vendor-th-amount">{t("modal.colAmount")}</th>
                    <th aria-label={t("modal.rowActionsAria")}></th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, index) => {
                    const lineTotal = Number(line.quantity) * Number(line.unitPrice);

                    return (
                      <tr key={`${line.nomenclatureId}-${index}`}>
                        <td>
                          <div className="purchase-line-name">
                            <strong title={lineName(line)}>{lineName(line)}</strong>
                            {lineCode(line) && <small>{lineCode(line)}</small>}
                          </div>
                        </td>
                        <td>{lineUnit(line)}</td>
                        <td>
                          <input
                            className="purchase-line-number"
                            aria-label={t("modal.quantityAria", { name: lineName(line) })}
                            type="number"
                            min="0.01"
                            step="0.01"
                            required
                            value={line.quantity}
                            onChange={(event) => updateLine(index, { quantity: event.target.value })}
                          />
                        </td>
                        <td>
                          <input
                            className="purchase-line-number"
                            aria-label={t("modal.unitPriceAria", { name: lineName(line) })}
                            type="number"
                            min="0"
                            step="0.01"
                            required
                            value={line.unitPrice}
                            onChange={(event) => updateLine(index, { unitPrice: event.target.value })}
                          />
                        </td>
                        <td className="vendor-amount">
                          {Number.isFinite(lineTotal) ? fmt.money(lineTotal) : tc("emptyValue")}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            aria-label={t("modal.deleteRowAria", { name: lineName(line) })}
                            onClick={() => {
                              setLines((current) => current.filter((_, lineIndex) => lineIndex !== index));
                            }}
                          >
                            {tc("delete")}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {lines.length === 0 && (
                    <tr>
                      <td colSpan={6}>
                        {t("modal.linesEmpty")}
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <th colSpan={4}>{t("modal.total")}</th>
                    <th className="vendor-amount">{fmt.money(total)}</th>
                    <th></th>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>{tc("cancel")}</button>
          <button
            type="submit"
            className="panel-btn panel-btn-primary"
            disabled={saving || (!purchase && (vendors === null || vendors.length === 0)) || nomenclatures === null}
          >
            {saving ? tc("saving") : purchase ? t("modal.saveChanges") : t("modal.create")}
          </button>
        </div>
      </form>

      {pickerOpen && nomenclatures && createPortal(
        <BulkNomenclaturePicker
          title={t("modal.pickerTitle")}
          nomenclatures={nomenclatures}
          stock={stock}
          selected={lines}
          showUnitPrice
          applyLabel={tc("add")}
          onClose={() => setPickerOpen(false)}
          onApply={(nextLines) => {
            setLines(nextLines);
            setPickerOpen(false);
            setError(null);
          }}
        />,
        document.body,
      )}
    </Modal>
  );
}
