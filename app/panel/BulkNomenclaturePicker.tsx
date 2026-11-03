"use client";

import { useMemo, useState } from "react";
import {
  UNIT_LABELS,
  unitFromOrdinal,
  type NomenclatureListItem,
} from "../lib/api/inventory";
import { Modal } from "./Modal";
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

const money = (amount: number) =>
  `${amount.toLocaleString("az-AZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₼`;

export function BulkNomenclaturePicker({
  title = "Toplu nomenklatura əlavə et",
  nomenclatures,
  stock,
  selected,
  showUnitPrice = false,
  showNotes = false,
  enforceStock = false,
  applyLabel = "Əlavə et",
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
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<BulkNomenclatureLine[]>(() =>
    selected.map((line) => ({ ...line })),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
    return unit === null ? "—" : UNIT_LABELS[unitFromOrdinal(unit)];
  }

  function lineName(line: BulkNomenclatureLine) {
    return line.name || nomenclatureById.get(line.nomenclatureId)?.name || "—";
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
      setError("Ən azı bir nomenklatura seçin.");
      return;
    }

    for (const line of draft) {
      const name = lineName(line);
      const quantity = Number(line.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        setError(`«${name}» üçün müsbət miqdar daxil edin.`);
        return;
      }

      const onHand = stock[line.nomenclatureId];
      if (enforceStock && onHand !== undefined && quantity > onHand) {
        setError(`«${name}» üzrə qalıq kifayət deyil. Mövcud: ${onHand}.`);
        return;
      }

      if (showUnitPrice) {
        const unitPrice = Number(line.unitPrice);
        if (line.unitPrice.trim() === "" || !Number.isFinite(unitPrice) || unitPrice < 0) {
          setError(`«${name}» üçün düzgün vahid qiymət daxil edin.`);
          return;
        }
      }

      if (showNotes && line.notes.length > 500) {
        setError(`«${name}» üçün qeyd maksimum 500 simvol ola bilər.`);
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
      setError(err instanceof Error && err.message ? err.message : "Yadda saxlanıla bilmədi.");
      setSaving(false);
    }
  }

  return (
    <Modal title={title} wide onClose={onClose}>
      <div className="nomenclature-bulk">
        <div className="nomenclature-bulk-grid">
          <section className="nomenclature-bulk-panel" aria-label="Mövcud nomenklaturalar">
            <div className="nomenclature-bulk-head">
              <h3>Mövcud nomenklaturalar</h3>
              <input
                type="search"
                className="panel-search"
                placeholder="Nomenklatura axtar…"
                aria-label="Nomenklatura axtar"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="nomenclature-bulk-table-wrap">
              <table className="nomenclature-bulk-table">
                <thead>
                  <tr>
                    <th>Nomenklatura</th>
                    <th>Ölçü vahidi</th>
                    <th className="vendor-th-amount">Qalıq</th>
                    <th className="nomenclature-bulk-th-action">Əlavə et</th>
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
                        <td>{UNIT_LABELS[unitFromOrdinal(item.unit)]}</td>
                        <td className="vendor-amount">
                          {onHand === undefined ? "—" : onHand}
                        </td>
                        <td className="nomenclature-bulk-cell-action">
                          <button
                            type="button"
                            className={`nomenclature-add${isSelected ? " is-selected" : ""}`}
                            aria-label={
                              isSelected
                                ? `${item.name} artıq seçilib`
                                : outOfStock
                                  ? `${item.name} üzrə stok yoxdur`
                                  : `${item.name} əlavə et`
                            }
                            title={isSelected ? "Artıq seçilib" : outOfStock ? "Stok yoxdur" : "Əlavə et"}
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
                        Nomenklatura tapılmadı.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="nomenclature-bulk-panel" aria-label="Seçilmiş nomenklaturalar">
            <div className="nomenclature-bulk-head">
              <h3>Seçilmiş nomenklaturalar ({draft.length})</h3>
            </div>

            <div className="nomenclature-bulk-table-wrap">
              <table className="nomenclature-bulk-table nomenclature-bulk-selected">
                <thead>
                  <tr>
                    <th>Nomenklatura</th>
                    <th>Ölçü vahidi</th>
                    <th className="vendor-th-amount">Miqdar</th>
                    <th className="vendor-th-amount">Qalıq</th>
                    {showUnitPrice && <th className="vendor-th-amount">Vahid qiymət</th>}
                    {showNotes && <th>Qeyd</th>}
                    <th className="nomenclature-bulk-th-action">Sil</th>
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
                            aria-label={`${lineName(line)} miqdarı`}
                            value={line.quantity}
                            onChange={(event) => updateLine(index, { quantity: event.target.value })}
                          />
                        </td>
                        <td className="vendor-amount">
                          {onHand === undefined ? "—" : onHand}
                        </td>
                        {showUnitPrice && (
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              inputMode="decimal"
                              placeholder="0.00"
                              aria-label={`${lineName(line)} vahid qiyməti`}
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
                              placeholder="—"
                              maxLength={500}
                              aria-label={`${lineName(line)} qeydi`}
                              value={line.notes}
                              onChange={(event) => updateLine(index, { notes: event.target.value })}
                            />
                          </td>
                        )}
                        <td className="nomenclature-bulk-cell-action">
                          <button
                            type="button"
                            className="nomenclature-bulk-remove"
                            aria-label={`${lineName(line)} sil`}
                            onClick={() => removeLine(index)}
                          >
                            Sil
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {draft.length === 0 && (
                    <tr>
                      <td colSpan={columnCount} className="nomenclature-bulk-empty">
                        Nomenklatura seçilməyib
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
            Seçilmiş: {draft.length}
            {showUnitPrice && ` · Cəmi ${money(total)}`}
          </span>
          <button type="button" className="panel-btn" onClick={onClose} disabled={saving}>
            Ləğv et
          </button>
          <button
            type="button"
            className="panel-btn panel-btn-primary"
            disabled={draft.length === 0 || saving}
            onClick={handleApply}
          >
            {saving ? "Saxlanılır…" : applyLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
