"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { unitFromOrdinal, type NomenclatureListItem } from "../lib/api/inventory";
import { Modal } from "./Modal";
import { usePanelFormat } from "./shared/format";
import { useUnitLabel } from "./shared/useUnitLabel";
import "./bulk-nomenclature-picker.css";

export type BulkNomenclatureLine = {
  nomenclatureId: string;
  name: string;
  code: string;
  unit: number | null;
  quantity: string;
  unitPrice: string;
  notes: string;
};

export function BulkNomenclaturePicker({
  title,
  nomenclatures,
  stock,
  selected,
  showUnitPrice = false,
  showNotes = false,
  enforceStock = false,
  applyLabel,
  onClose,
  onApply,
}: {
  title?: string;
  nomenclatures: NomenclatureListItem[];
  stock: Record<string, number>;
  selected: BulkNomenclatureLine[];
  showUnitPrice?: boolean;
  showNotes?: boolean;
  enforceStock?: boolean;
  applyLabel?: string;
  onClose: () => void;
  onApply: (lines: BulkNomenclatureLine[]) => void | Promise<void>;
}) {
  const t = useTranslations("panel.bulk");
  const tCommon = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const unitLabelOf = useUnitLabel();

  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<BulkNomenclatureLine[]>(() =>
    selected.map((line) => ({ ...line })),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const money = (amount: number) => fmt.money(amount);

  const nomenclatureById = useMemo(
    () => new Map(nomenclatures.map((item) => [item.id, item])),
    [nomenclatures],
  );

  const query = search.trim().toLowerCase();
  const available = useMemo(
    () =>
      nomenclatures.filter(
        (item) =>
          !query ||
          item.name.toLowerCase().includes(query) ||
          item.code.toLowerCase().includes(query),
      ),
    [nomenclatures, query],
  );

  const selectedIds = new Set(draft.map((line) => line.nomenclatureId));
  const columnCount = 5 + (showUnitPrice ? 1 : 0) + (showNotes ? 1 : 0);

  const total = draft.reduce((sum, line) => {
    const quantity = Number(line.quantity);
    const unitPrice = Number(line.unitPrice);
    return sum + (Number.isFinite(quantity * unitPrice) ? quantity * unitPrice : 0);
  }, 0);

  function unitLabel(line: BulkNomenclatureLine) {
    const unit = line.unit ?? nomenclatureById.get(line.nomenclatureId)?.unit ?? null;
    return unit === null ? tCommon("emptyValue") : unitLabelOf(unitFromOrdinal(unit));
  }

  function lineName(line: BulkNomenclatureLine) {
    return line.name || nomenclatureById.get(line.nomenclatureId)?.name || tCommon("emptyValue");
  }

  function lineCode(line: BulkNomenclatureLine) {
    return line.code || nomenclatureById.get(line.nomenclatureId)?.code || "";
  }

  function addItem(item: NomenclatureListItem) {
    if (selectedIds.has(item.id)) return;
    setDraft((current) => [
      ...current,
      {
        nomenclatureId: item.id,
        name: item.name,
        code: item.code,
        unit: item.unit,
        quantity: "1",
        unitPrice: "",
        notes: "",
      },
    ]);
    setError(null);
  }

  function updateLine(index: number, patch: Partial<BulkNomenclatureLine>) {
    setDraft((current) =>
      current.map((line, lineIndex) => (lineIndex === index ? { ...line, ...patch } : line)),
    );
    setError(null);
  }

  function removeLine(index: number) {
    setDraft((current) => current.filter((_, lineIndex) => lineIndex !== index));
    setError(null);
  }

  async function handleApply() {
    if (draft.length === 0) {
      setError(t("minOne"));
      return;
    }

    for (const line of draft) {
      const name = lineName(line);
      const quantity = Number(line.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        setError(t("positiveQuantity", { name }));
        return;
      }

      const onHand = stock[line.nomenclatureId];
      if (enforceStock && onHand !== undefined && quantity > onHand) {
        setError(t("insufficientStock", { name, count: onHand }));
        return;
      }

      if (showUnitPrice) {
        const unitPrice = Number(line.unitPrice);
        if (line.unitPrice.trim() === "" || !Number.isFinite(unitPrice) || unitPrice < 0) {
          setError(t("invalidUnitPrice", { name }));
          return;
        }
      }

      if (showNotes && line.notes.length > 500) {
        setError(t("noteTooLong", { name }));
        return;
      }
    }

    const normalized = draft.map((line) => {
      const item = nomenclatureById.get(line.nomenclatureId);
      return {
        ...line,
        name: lineName(line),
        code: lineCode(line),
        unit: line.unit ?? item?.unit ?? null,
        quantity: String(Number(line.quantity)),
        unitPrice: showUnitPrice ? String(Number(line.unitPrice)) : "",
        notes: showNotes ? line.notes.trim() : "",
      };
    });

    setSaving(true);
    setError(null);
    try {
      await onApply(normalized);
      setSaving(false);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : tCommon("saveFailed"));
      setSaving(false);
    }
  }

  return (
    <Modal title={title ?? t("title")} wide onClose={onClose}>
      <div className="nomenclature-bulk">
        <div className="nomenclature-bulk-grid">
          <section className="nomenclature-bulk-panel" aria-label={t("available")}>
            <div className="nomenclature-bulk-head">
              <h3>{t("available")}</h3>
              <input
                type="search"
                className="panel-search"
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchAria")}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="nomenclature-bulk-table-wrap">
              <table className="nomenclature-bulk-table">
                <thead>
                  <tr>
                    <th>{t("nomenclature")}</th>
                    <th>{t("unit")}</th>
                    <th className="vendor-th-amount">{t("onHand")}</th>
                    <th className="nomenclature-bulk-th-action">{t("add")}</th>
                  </tr>
                </thead>
                <tbody>
                  {available.map((item) => {
                    const isSelected = selectedIds.has(item.id);
                    const onHand = stock[item.id];
                    const outOfStock = enforceStock && onHand !== undefined && onHand <= 0;
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="nomenclature-bulk-name">
                            <strong title={item.name}>{item.name}</strong>
                            <small>{item.code}</small>
                          </div>
                        </td>
                        <td>{unitLabelOf(unitFromOrdinal(item.unit))}</td>
                        <td className="vendor-amount">
                          {onHand === undefined ? tCommon("emptyValue") : onHand}
                        </td>
                        <td className="nomenclature-bulk-cell-action">
                          <button
                            type="button"
                            className={`nomenclature-add${isSelected ? " is-selected" : ""}`}
                            aria-label={
                              isSelected
                                ? t("alreadySelectedAria", { name: item.name })
                                : outOfStock
                                  ? t("outOfStockAria", { name: item.name })
                                  : t("addAria", { name: item.name })
                            }
                            title={isSelected ? t("alreadySelected") : outOfStock ? t("outOfStock") : t("add")}
                            disabled={isSelected || outOfStock}
                            onClick={() => addItem(item)}
                          >
                            {isSelected ? "✓" : "+"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {available.length === 0 && (
                    <tr>
                      <td colSpan={4} className="nomenclature-bulk-empty">
                        {t("empty")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="nomenclature-bulk-panel" aria-label={t("selectedTitle", { count: draft.length })}>
            <div className="nomenclature-bulk-head">
              <h3>{t("selectedTitle", { count: draft.length })}</h3>
            </div>

            <div className="nomenclature-bulk-table-wrap">
              <table className="nomenclature-bulk-table nomenclature-bulk-selected">
                <thead>
                  <tr>
                    <th>{t("nomenclature")}</th>
                    <th>{t("unit")}</th>
                    <th className="vendor-th-amount">{tCommon("quantity")}</th>
                    <th className="vendor-th-amount">{t("onHand")}</th>
                    {showUnitPrice && <th className="vendor-th-amount">{tCommon("unitPrice")}</th>}
                    {showNotes && <th>{tCommon("notes")}</th>}
                    <th className="nomenclature-bulk-th-action">{tCommon("delete")}</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.map((line, index) => {
                    const onHand = stock[line.nomenclatureId];
                    return (
                      <tr key={line.nomenclatureId}>
                        <td>
                          <div className="nomenclature-bulk-name">
                            <strong title={lineName(line)}>{lineName(line)}</strong>
                            <small>{lineCode(line)}</small>
                          </div>
                        </td>
                        <td>{unitLabel(line)}</td>
                        <td>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            inputMode="decimal"
                            max={enforceStock && onHand !== undefined ? onHand : undefined}
                            aria-label={t("quantityAria", { name: lineName(line) })}
                            value={line.quantity}
                            onChange={(event) => updateLine(index, { quantity: event.target.value })}
                          />
                        </td>
                        <td className="vendor-amount">
                          {onHand === undefined ? tCommon("emptyValue") : onHand}
                        </td>
                        {showUnitPrice && (
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              inputMode="decimal"
                              placeholder="0.00"
                              aria-label={t("unitPriceAria", { name: lineName(line) })}
                              value={line.unitPrice}
                              onChange={(event) => updateLine(index, { unitPrice: event.target.value })}
                            />
                          </td>
                        )}
                        {showNotes && (
                          <td>
                            <input
                              type="text"
                              className="nomenclature-bulk-note"
                              placeholder={tCommon("emptyValue")}
                              maxLength={500}
                              aria-label={t("noteAria", { name: lineName(line) })}
                              value={line.notes}
                              onChange={(event) => updateLine(index, { notes: event.target.value })}
                            />
                          </td>
                        )}
                        <td className="nomenclature-bulk-cell-action">
                          <button
                            type="button"
                            className="nomenclature-bulk-remove"
                            aria-label={t("removeAria", { name: lineName(line) })}
                            onClick={() => removeLine(index)}
                          >
                            {tCommon("delete")}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {draft.length === 0 && (
                    <tr>
                      <td colSpan={columnCount} className="nomenclature-bulk-empty">
                        {t("noneSelected")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="form-actions nomenclature-bulk-foot">
          <span className="nomenclature-bulk-total">
            {t("selectedCount", { count: draft.length })}
            {showUnitPrice && ` · ${t("total", { amount: money(total) })}`}
          </span>
          <button type="button" className="panel-btn" onClick={onClose} disabled={saving}>
            {tCommon("cancel")}
          </button>
          <button
            type="button"
            className="panel-btn panel-btn-primary"
            disabled={draft.length === 0 || saving}
            onClick={handleApply}
          >
            {saving ? tCommon("saving") : (applyLabel ?? tCommon("add"))}
          </button>
        </div>
      </div>
    </Modal>
  );
}
