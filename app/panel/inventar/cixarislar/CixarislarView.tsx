"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../../lib/auth/roles";
import { dateOnly } from "../../../lib/format";
import {
  UNIT_LABELS,
  createIssue,
  getAllStock,
  searchIssues,
  searchNomenclatures,
  unitFromOrdinal,
  type IssueListItem,
  type NomenclatureListItem,
} from "../../../lib/api/inventory";
import {
  BulkNomenclaturePicker,
  type BulkNomenclatureLine,
} from "../../BulkNomenclaturePicker";
import { Modal } from "../../Modal";
import { DateInput } from "../../../components/DateInput";
import { errorMessage, formatQuantity } from "../shared";
import { MovementView } from "../MovementView";

const PAGE_SIZE = 12;

type Tab = "documents" | "journal";

export function CixarislarView() {
  const auth = useAuth();
  const canManage = useCanDoEverything();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("documents");
  const [issues, setIssues] = useState<IssueListItem[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filterSignature = JSON.stringify(searchTerm);
  const [prevFilterSignature, setPrevFilterSignature] = useState(filterSignature);
  if (filterSignature !== prevFilterSignature) {
    setPrevFilterSignature(filterSignature);
    setPageNumber(1);
  }

  useEffect(() => {
    if (auth.status !== "authenticated" || tab !== "documents") return;
    searchIssues(auth.accessToken, {
      searchTerm: searchTerm || undefined,
      page: pageNumber,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setIssues(res.issues);
        setTotalCount(res.totalCount);
        setError(null);
      })
      .catch((err: unknown) => setError(errorMessage(err)));
  }, [auth, tab, searchTerm, pageNumber, reloadKey]);

  if (auth.status !== "authenticated") return null;

  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div>
      <div className="panel-tabs" role="tablist" aria-label="Çıxarış bölmələri">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "documents"}
          className={`panel-tab${tab === "documents" ? " active" : ""}`}
          onClick={() => setTab("documents")}
        >
          Sənədlər
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "journal"}
          className={`panel-tab${tab === "journal" ? " active" : ""}`}
          onClick={() => setTab("journal")}
        >
          Jurnal
        </button>
      </div>

      {tab === "journal" ? (
        <MovementView transactionType="Issue" disableCreate />
      ) : (
        <>
          <div className="panel-toolbar">
            <input
              className="panel-search"
              placeholder="Axtar (sənəd nömrəsi, qeyd…)"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
            {canManage && (
              <button
                type="button"
                className="panel-btn panel-btn-primary"
                onClick={() => setCreateOpen(true)}
              >
                + Yeni çıxarış
              </button>
            )}
          </div>

          {error && <p className="form-error">{error}</p>}

          {!issues ? (
            <p className="panel-page-lead">Yüklənir…</p>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Sənəd</th>
                    <th>Tarix</th>
                    <th className="vendor-th-amount">Sətir sayı</th>
                    <th>Qeyd</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {issues.length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        {searchTerm
                          ? "Nəticə tapılmadı."
                          : "Hələ çıxarış sənədi yoxdur — «Yeni çıxarış» ilə yaradın."}
                      </td>
                    </tr>
                  )}
                  {issues.map((issue) => (
                    <tr
                      key={issue.id}
                      className="data-table-row-clickable"
                      tabIndex={0}
                      role="link"
                      aria-label={`${issue.issueNumber} sənədinin detalını aç`}
                      onClick={(event) => {
                        if (!(event.target as HTMLElement).closest("a,button")) {
                          router.push(`/panel/inventar/cixarislar/${issue.id}`);
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !(event.target as HTMLElement).closest("a,button")) {
                          router.push(`/panel/inventar/cixarislar/${issue.id}`);
                        }
                      }}
                    >
                      <td>
                        <Link className="owner-link" href={`/panel/inventar/cixarislar/${issue.id}`}>
                          {issue.issueNumber}
                        </Link>
                      </td>
                      <td>{dateOnly(issue.issueDate)}</td>
                      <td className="vendor-amount">{issue.lineCount}</td>
                      <td className="ledger-cell-note">{issue.note || "—"}</td>
                      <td>
                        <div className="data-table-actions">
                          <Link className="panel-btn panel-btn-sm" href={`/panel/inventar/cixarislar/${issue.id}`}>
                            Detal
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="panel-pagination">
                <span>
                  Cəmi {totalCount} sənəd — səhifə {pageNumber}/{pageCount}
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="panel-btn panel-btn-sm"
                    disabled={pageNumber <= 1}
                    onClick={() => setPageNumber((page) => Math.max(1, page - 1))}
                  >
                    Əvvəlki
                  </button>
                  <button
                    type="button"
                    className="panel-btn panel-btn-sm"
                    disabled={pageNumber >= pageCount}
                    onClick={() => setPageNumber((page) => page + 1)}
                  >
                    Növbəti
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {createOpen && (
        <CreateIssueModal
          onClose={() => setCreateOpen(false)}
          onSaved={(issueId) => {
            setCreateOpen(false);
            setReloadKey((key) => key + 1);
            router.push(`/panel/inventar/cixarislar/${issueId}`);
          }}
        />
      )}
    </div>
  );
}

function CreateIssueModal({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (issueId: string) => void;
}) {
  const auth = useAuth();
  const [nomenclatures, setNomenclatures] = useState<NomenclatureListItem[] | null>(null);
  const [stock, setStock] = useState<Record<string, number>>({});
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<BulkNomenclatureLine[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (auth.status !== "authenticated") return;

    searchNomenclatures(auth.accessToken, { pageSize: 500 })
      .then((result) => setNomenclatures(result.nomenclatures.filter((item) => item.isActive)))
      .catch((err: unknown) => setError(errorMessage(err)));

    getAllStock(auth.accessToken, 1, 500)
      .then((items) =>
        setStock(Object.fromEntries(items.map((item) => [item.nomenclatureId, item.quantityOnHand]))),
      )
      .catch(() => setStock({}));
  }, [auth]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;
  const nomenclatureById = new Map((nomenclatures ?? []).map((item) => [item.id, item]));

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

  function updateLine(index: number, patch: Partial<BulkNomenclatureLine>) {
    setLines((current) => current.map((line, lineIndex) =>
      lineIndex === index ? { ...line, ...patch } : line,
    ));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!issueDate) {
      setError("Çıxarış tarixini qeyd edin.");
      return;
    }
    if (lines.length === 0) {
      setError("Ən azı bir nomenklatura əlavə edin.");
      return;
    }

    const requestLines = lines.map((line) => ({
      nomenclatureId: line.nomenclatureId,
      quantity: Number(line.quantity),
      notes: line.notes.trim() || null,
    }));

    if (requestLines.some((line) =>
      !line.nomenclatureId ||
      !Number.isFinite(line.quantity) ||
      line.quantity <= 0,
    )) {
      setError("Hər sətirdə nomenklatura və müsbət miqdar seçin.");
      return;
    }

    const insufficient = requestLines.find((line) => {
      const onHand = stock[line.nomenclatureId];
      return onHand !== undefined && line.quantity > onHand;
    });
    if (insufficient) {
      const name = nomenclatureById.get(insufficient.nomenclatureId)?.name ?? "Nomenklatura";
      setError(`«${name}» üzrə qalıq kifayət deyil. Mövcud: ${formatQuantity(stock[insufficient.nomenclatureId])}.`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const result = await createIssue(accessToken, {
        issueDate,
        note: note.trim() || null,
        lines: requestLines,
      });
      onSaved(result.id);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Yeni çıxarış sənədi" onClose={onClose} wide>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="issue-date">Çıxarış tarixi</label>
            <DateInput
              id="issue-date"
              required
              value={issueDate}
              onChange={(event) => setIssueDate(event.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="issue-note">Qeyd</label>
          <textarea
            id="issue-note"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>

        <section className="purchase-entry-lines" aria-label="Çıxarış sətirləri">
          <div className="form-section-head">
            <div>
              <h3>Çıxarış sətirləri</h3>
              <p className="panel-page-lead">
                Nomenklaturaları toplu şəkildə seçib miqdar və qeydi daxil edin.
                Sənəd yaradılan kimi stokdan çıxılır.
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
              <table className="data-table purchase-entry-table issue-entry-table">
                <thead>
                  <tr>
                    <th>Nomenklatura</th>
                    <th>Ölçü vahidi</th>
                    <th className="vendor-th-amount">Miqdar</th>
                    <th className="vendor-th-amount">Qalıq</th>
                    <th>Qeyd</th>
                    <th aria-label="Sətir əməliyyatı"></th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, index) => {
                    const onHand = stock[line.nomenclatureId];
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
                            max={onHand !== undefined ? onHand : undefined}
                            required
                            value={line.quantity}
                            onChange={(event) => updateLine(index, { quantity: event.target.value })}
                          />
                        </td>
                        <td className="vendor-amount">
                          {onHand === undefined ? "—" : formatQuantity(onHand)}
                        </td>
                        <td>
                          <input
                            className="purchase-line-text"
                            aria-label={`${lineName(line)} qeydi`}
                            type="text"
                            maxLength={500}
                            placeholder="—"
                            value={line.notes}
                            onChange={(event) => updateLine(index, { notes: event.target.value })}
                          />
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
                        Çıxarışa əlavə edilmiş nomenklatura yoxdur — «Nomenklatura əlavə et»
                        düyməsi ilə seçin.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>Ləğv et</button>
          <button
            type="submit"
            className="panel-btn panel-btn-primary"
            disabled={saving || nomenclatures === null}
          >
            {saving ? "Qeyd edilir…" : "Çıxarışı qeyd et"}
          </button>
        </div>
      </form>

      {pickerOpen && nomenclatures && createPortal(
        <BulkNomenclaturePicker
          title="Toplu çıxarış əlavə et"
          nomenclatures={nomenclatures}
          stock={stock}
          selected={lines}
          showNotes
          enforceStock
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
