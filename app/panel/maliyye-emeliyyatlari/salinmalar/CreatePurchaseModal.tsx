"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../../../lib/auth/AuthContext";
import { ApiError } from "../../../lib/api/client";
import {
  UNIT_LABELS,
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

function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) return "Bu əməliyyat üçün icazəniz yoxdur.";
    return `Backend xətası (${error.status}): ${error.message}`;
  }
  return "Backend-ə qoşulmaq mümkün olmadı.";
}

const money = (amount: number) =>
  `${amount.toLocaleString("az-AZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₼`;

export function CreatePurchaseModal({
  purchase,
  onClose,
  onSaved,
}: {
  purchase?: PurchaseResponse;
  onClose: () => void;
  onSaved: (purchaseId: string) => void;
}) {
  const auth = useAuth();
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
    if (auth.status !== "authenticated") return;

    if (!purchase) {
      searchVendors(auth.accessToken, { pageSize: 200 })
        .then((result) => setVendors(result.vendors.filter((vendor) => vendor.isActive)))
        .catch((err: unknown) => setError(errorMessage(err)));
    }

    searchNomenclatures(auth.accessToken, { pageSize: 500 })
      .then((result) => setNomenclatures(result.nomenclatures.filter((item) => item.isActive)))
      .catch((err: unknown) => setError(errorMessage(err)));

    getAllStock(auth.accessToken, 1, 500)
      .then((items) =>
        setStock(Object.fromEntries(items.map((item) => [item.nomenclatureId, item.quantityOnHand]))),
      )
      .catch(() => setStock({}));
  }, [auth, purchase]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;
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
    return line.name || nomenclatureById.get(line.nomenclatureId)?.name || "—";
  }

  function lineCode(line: BulkNomenclatureLine) {
    return line.code || nomenclatureById.get(line.nomenclatureId)?.code || "";
  }

  function lineUnit(line: BulkNomenclatureLine) {
    const unit = line.unit ?? nomenclatureById.get(line.nomenclatureId)?.unit ?? null;
    return unit === null ? "—" : UNIT_LABELS[unitFromOrdinal(unit)];
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!vendorId) {
      setError("Tədarükçü seçin.");
      return;
    }
    if (!purchaseDate) {
      setError("Satınalma tarixini qeyd edin.");
      return;
    }
    if (lines.length === 0) {
      setError("Ən azı bir nomenklatura əlavə edin.");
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
      setError("Hər sətirdə nomenklatura, müsbət miqdar və düzgün qiymət seçin.");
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
      title={purchase ? "Satınalmanı redaktə et" : "Yeni satınalma"}
      onClose={onClose}
      wide
    >
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error" role="alert">{error}</p>}

        {purchase ? (
          <div className="form-field">
            <label>Tədarükçü</label>
            <div className="purchase-vendor-readonly">{purchase.vendorName ?? "—"}</div>
          </div>
        ) : (
          <div className="form-field">
            <label htmlFor="purchase-vendor">Tədarükçü</label>
            {vendors === null ? (
              <p className="panel-page-lead">Tədarükçülər yüklənir…</p>
            ) : vendors.length === 0 ? (
              <p className="panel-page-lead">
                Aktiv tədarükçü yoxdur — əvvəlcə Tədarükçülər bölməsindən əlavə edin.
              </p>
            ) : (
              <select
                id="purchase-vendor"
                required
                value={vendorId}
                onChange={(event) => setVendorId(event.target.value)}
              >
                <option value="">Tədarükçü seçin…</option>
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                ))}
              </select>
            )}
          </div>
        )}

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="purchase-date">Satınalma tarixi</label>
            <DateInput
              id="purchase-date"
              required
              value={purchaseDate}
              onChange={(event) => setPurchaseDate(event.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="purchase-note">Qeyd</label>
          <textarea id="purchase-note" rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
        </div>

        <section className="purchase-entry-lines" aria-label="Satınalma sətirləri">
          <div className="form-section-head">
            <div>
              <h3>Satınalma sətirləri</h3>
              <p className="panel-page-lead">
                Nomenklaturaları toplu şəkildə seçib miqdar və vahid qiyməti daxil edin.
              </p>
            </div>
            <button
              type="button"
              className="panel-btn panel-btn-sm"
              disabled={!nomenclatures}
              onClick={() => setPickerOpen(true)}
            >
              + Nomenklatura əlavə et
            </button>
          </div>

          {nomenclatures === null ? (
            <p className="panel-page-lead">Nomenklaturalar yüklənir…</p>
          ) : (
            <div className="purchase-entry-table-wrap">
              <table className="data-table purchase-entry-table">
                <thead>
                  <tr>
                    <th>Nomenklatura</th>
                    <th>Ölçü vahidi</th>
                    <th className="vendor-th-amount">Miqdar</th>
                    <th className="vendor-th-amount">Vahid qiymət</th>
                    <th className="vendor-th-amount">Məbləğ</th>
                    <th aria-label="Sətir əməliyyatı"></th>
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
                            aria-label={`${lineName(line)} miqdarı`}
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
                            aria-label={`${lineName(line)} vahid qiyməti`}
                            type="number"
                            min="0"
                            step="0.01"
                            required
                            value={line.unitPrice}
                            onChange={(event) => updateLine(index, { unitPrice: event.target.value })}
                          />
                        </td>
                        <td className="vendor-amount">
                          {Number.isFinite(lineTotal) ? money(lineTotal) : "—"}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            aria-label={`${lineName(line)} sətrini sil`}
                            onClick={() => {
                              setLines((current) => current.filter((_, lineIndex) => lineIndex !== index));
                            }}
                          >
                            Sil
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {lines.length === 0 && (
                    <tr>
                      <td colSpan={6}>
                        Satınalmaya əlavə edilmiş nomenklatura yoxdur — «Nomenklatura əlavə et»
                        düyməsi ilə seçin.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <th colSpan={4}>Yekun məbləğ</th>
                    <th className="vendor-amount">{money(total)}</th>
                    <th></th>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>

        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>Ləğv et</button>
          <button
            type="submit"
            className="panel-btn panel-btn-primary"
            disabled={saving || (!purchase && (vendors === null || vendors.length === 0)) || nomenclatures === null}
          >
            {saving ? "Saxlanılır…" : purchase ? "Dəyişiklikləri saxla" : "Satınalmanı yarat"}
          </button>
        </div>
      </form>

      {pickerOpen && nomenclatures && createPortal(
        <BulkNomenclaturePicker
          title="Satınalma üçün nomenklatura seç"
          nomenclatures={nomenclatures}
          stock={stock}
          selected={lines}
          showUnitPrice
          applyLabel="Əlavə et"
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
