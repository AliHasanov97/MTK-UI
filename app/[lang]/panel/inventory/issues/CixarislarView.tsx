"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { createPortal } from "react-dom";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useCanDoEverything } from "../../../lib/auth/roles";
import {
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
import { useUnitLabel } from "../../shared/useUnitLabel";
import { usePanelFormat } from "../../shared/format";
import { useErrorMessages } from "../../shared/errors";
import { MovementView } from "../MovementView";
import { Pagination } from "../../shared/ui/Pagination";
import { useDebouncedValue } from "../../shared/hooks/useDebouncedValue";
import { TableActions } from "../../shared/ui/TableActions";

const PAGE_SIZE = 12;

type Tab = "documents" | "journal";

export function CixarislarView() {
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const canManage = useCanDoEverything();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("documents");
  const [issues, setIssues] = useState<IssueListItem[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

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
      <div className="panel-tabs" role="tablist" aria-label={t("issues.tabsLabel")}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "documents"}
          className={`panel-tab${tab === "documents" ? " active" : ""}`}
          onClick={() => setTab("documents")}
        >
          {t("issues.tabDocuments")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "journal"}
          className={`panel-tab${tab === "journal" ? " active" : ""}`}
          onClick={() => setTab("journal")}
        >
          {t("issues.tabJournal")}
        </button>
      </div>

      {tab === "journal" ? (
        <MovementView transactionType="Issue" disableCreate />
      ) : (
        <>
          <div className="panel-toolbar">
            <input
              className="panel-search"
              placeholder={t("issues.searchPlaceholder")}
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
            {canManage && (
              <button
                type="button"
                className="panel-btn panel-btn-primary"
                onClick={() => setCreateOpen(true)}
              >
                {t("actions.newIssue")}
              </button>
            )}
          </div>

          {error && <p className="form-error">{error}</p>}

          {!issues ? (
            <p className="panel-page-lead">{tc("loading")}</p>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t("fields.document")}</th>
                    <th>{tc("date")}</th>
                    <th className="vendor-th-amount">{t("fields.lineCount")}</th>
                    <th>{tc("notes")}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {issues.length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        {searchTerm
                          ? t("issues.noResults")
                          : t("issues.empty")}
                      </td>
                    </tr>
                  )}
                  {issues.map((issue) => (
                    <tr
                      key={issue.id}
                      className="data-table-row-clickable"
                      tabIndex={0}
                      role="link"
                      aria-label={t("issues.rowAria", { number: issue.issueNumber })}
                      onClick={(event) => {
                        if (!(event.target as HTMLElement).closest("a,button")) {
                          router.push(`/panel/inventory/issues/${issue.id}`);
                        }
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !(event.target as HTMLElement).closest("a,button")) {
                          router.push(`/panel/inventory/issues/${issue.id}`);
                        }
                      }}
                    >
                      <td>
                        <Link className="owner-link" href={`/panel/inventory/issues/${issue.id}`}>
                          {issue.issueNumber}
                        </Link>
                      </td>
                      <td>{fmt.date(issue.issueDate)}</td>
                      <td className="vendor-amount">{issue.lineCount}</td>
                      <td className="ledger-cell-note">{issue.note || tc("emptyValue")}</td>
                      <td>
                        <TableActions>
                          <Link className="panel-btn panel-btn-sm" href={`/panel/inventory/issues/${issue.id}`}>
                            {t("actions.details")}
                          </Link>
                        </TableActions>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                page={pageNumber}
                pageCount={pageCount}
                onChange={setPageNumber}
                label={t("issues.pagination", { count: totalCount, page: pageNumber, pages: pageCount })}
              />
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
            router.push(`/panel/inventory/issues/${issueId}`);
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
  const t = useTranslations("panel.inventory");
  const tc = useTranslations("panel.common");
  const unitLabel = useUnitLabel();
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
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
    return line.name || nomenclatureById.get(line.nomenclatureId)?.name || tc("emptyValue");
  }

  function lineCode(line: BulkNomenclatureLine) {
    return line.code || nomenclatureById.get(line.nomenclatureId)?.code || "";
  }

  function lineUnit(line: BulkNomenclatureLine) {
    const unit = line.unit ?? nomenclatureById.get(line.nomenclatureId)?.unit ?? null;
    return unit === null ? tc("emptyValue") : unitLabel(unitFromOrdinal(unit));
  }

  function updateLine(index: number, patch: Partial<BulkNomenclatureLine>) {
    setLines((current) => current.map((line, lineIndex) =>
      lineIndex === index ? { ...line, ...patch } : line,
    ));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!issueDate) {
      setError(t("issues.dateRequired"));
      return;
    }
    if (lines.length === 0) {
      setError(t("issues.linesRequired"));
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
      setError(t("issues.invalidLines"));
      return;
    }

    const insufficient = requestLines.find((line) => {
      const onHand = stock[line.nomenclatureId];
      return onHand !== undefined && line.quantity > onHand;
    });
    if (insufficient) {
      const name = nomenclatureById.get(insufficient.nomenclatureId)?.name ?? t("issues.nomenclatureFallback");
      setError(t("issues.insufficientStock", {
        name,
        count: fmt.quantity(stock[insufficient.nomenclatureId]),
      }));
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
    <Modal title={t("issues.newDocument")} onClose={onClose} wide>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="form-row">
          <div className="form-field">
            <label htmlFor="issue-date">{t("issues.issueDate")}</label>
            <DateInput
              id="issue-date"
              required
              value={issueDate}
              onChange={(event) => setIssueDate(event.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="issue-note">{tc("notes")}</label>
          <textarea
            id="issue-note"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>

        <section className="purchase-entry-lines" aria-label={t("issues.linesAria")}>
          <div className="form-section-head">
            <div>
              <h3>{t("issues.linesTitle")}</h3>
              <p className="panel-page-lead">{t("issues.linesHint")}</p>
            </div>
            <button
              type="button"
              className="panel-btn panel-btn-sm"
              disabled={!nomenclatures}
              onClick={() => setPickerOpen(true)}
            >
              {t("actions.addNomenclature")}
            </button>
          </div>

          {nomenclatures === null ? (
            <p className="panel-page-lead">{t("issues.loadingNomenclatures")}</p>
          ) : (
            <div className="purchase-entry-table-wrap">
              <table className="data-table purchase-entry-table issue-entry-table">
                <thead>
                  <tr>
                    <th>{t("fields.nomenclature")}</th>
                    <th>{t("fields.unit")}</th>
                    <th className="vendor-th-amount">{tc("quantity")}</th>
                    <th className="vendor-th-amount">{t("fields.stock")}</th>
                    <th>{tc("notes")}</th>
                    <th aria-label={t("issues.lineActionsAria")}></th>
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
                            aria-label={t("issues.quantityAria", { name: lineName(line) })}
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
                          {onHand === undefined ? tc("emptyValue") : fmt.quantity(onHand)}
                        </td>
                        <td>
                          <input
                            className="purchase-line-text"
                            aria-label={t("issues.noteAria", { name: lineName(line) })}
                            type="text"
                            maxLength={500}
                            placeholder={tc("emptyValue")}
                            value={line.notes}
                            onChange={(event) => updateLine(index, { notes: event.target.value })}
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="panel-btn panel-btn-sm panel-btn-danger"
                            aria-label={t("issues.removeAria", { name: lineName(line) })}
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
                        {t("issues.emptyLines")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="form-actions">
          <button type="button" className="panel-btn" onClick={onClose}>{tc("cancel")}</button>
          <button
            type="submit"
            className="panel-btn panel-btn-primary"
            disabled={saving || nomenclatures === null}
          >
            {saving ? t("actions.recording") : t("actions.recordIssue")}
          </button>
        </div>
      </form>

      {pickerOpen && nomenclatures && createPortal(
        <BulkNomenclaturePicker
          title={t("issues.bulkTitle")}
          nomenclatures={nomenclatures}
          stock={stock}
          selected={lines}
          showNotes
          enforceStock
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
