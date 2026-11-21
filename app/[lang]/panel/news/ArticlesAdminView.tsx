"use client";

import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  deleteArticle,
  getArticleForEdit,
  publishArticle,
  searchArticles,
  type Article,
  type ArticleListItem,
  type ArticleStatus,
  type ArticlesPage,
} from "../../lib/api/articles";
import { Modal } from "../Modal";
import { ArticleFormModal } from "./ArticleFormModal";
import "./articles.css";
import { useErrorMessages } from "../shared/errors";
import { Pagination } from "../shared/ui/Pagination";
import { useAccessToken } from "../shared/hooks/useAccessToken";
import { TableActions } from "../shared/ui/TableActions";
import { usePanelFormat } from "../shared/format";

const PAGE_SIZE = 10;
const STATUSES: ArticleStatus[] = ["Draft", "Published", "Archived"];

export function ArticlesAdminView() {
  const t = useTranslations("panel.news");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const fmt = usePanelFormat();
  const locale = useLocale();
  const errorMessage = useErrorMessages({ denied: t("denied") });
  const authToken = useAccessToken();
  const [status, setStatus] = useState<ArticleStatus | "">("");
  const [language, setLanguage] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ArticlesPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Article | "new" | null>(null);
  const [toDelete, setToDelete] = useState<ArticleListItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  const accessToken = !!authToken ? authToken : null;

  // Axtarış sahəsi: yazmağı dayandırandan sonra sorğu göndərilir.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    searchArticles(accessToken, {
      page,
      pageSize: PAGE_SIZE,
      status: status || undefined,
      language: language || undefined,
      searchTerm,
    })
      .then((res) => {
        if (cancelled) return;
        setResult(res);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, status, language, searchTerm, page, reload, errorMessage]);

  const refresh = useCallback(() => setReload((n) => n + 1), []);

  if (!authToken) return null;
  const token = authToken;

  const statusLabel = (value: string) =>
    t.has(`status.${value}`) ? t(`status.${value}`) : value;

  /** Dil kodunun görünən adı ("az" → "Azərbaycan dili"). */
  const languageLabel = (value: string) =>
    t.has(`languages.${value}`) ? t(`languages.${value}`) : value.toUpperCase();

  async function runAction(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // Siyahıda mətn yoxdur — redaktə üçün tam xəbər ayrıca yüklənir.
  async function openEdit(item: ArticleListItem) {
    setBusy(true);
    setError(null);
    const full = await getArticleForEdit(item.id);
    setBusy(false);
    if (full) setEditing(full);
    else setError(t("loadFailed"));
  }

  return (
    <div className="panel-page">
      <div className="art-head">
        <div>
          <h1>{t("title")}</h1>
          <p className="panel-page-lead">{t("lead")}</p>
        </div>
        <button type="button" className="panel-btn panel-btn-primary" onClick={() => setEditing("new")}>
          {t("newArticle")}
        </button>
      </div>

      <div className="art-tabs">
        <button
          type="button"
          className={status === "" ? "art-tab active" : "art-tab"}
          onClick={() => {
            setStatus("");
            setPage(1);
          }}
        >
          {tc("all")}
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            className={status === s ? "art-tab active" : "art-tab"}
            onClick={() => {
              setStatus(s);
              setPage(1);
            }}
          >
            {statusLabel(s)}
          </button>
        ))}
      </div>

      <div className="panel-toolbar">
        <input
          className="panel-search"
          type="search"
          placeholder={t("searchPlaceholder")}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select
          className="panel-select"
          aria-label={t("table.language")}
          value={language}
          onChange={(e) => {
            setLanguage(e.target.value);
            setPage(1);
          }}
        >
          <option value="">{tc("all")}</option>
          <option value="az">{t("languages.az")}</option>
          <option value="ru">{t("languages.ru")}</option>
          <option value="kk">{t("languages.kk")}</option>
          <option value="en">{t("languages.en")}</option>
        </select>
      </div>

      {error && (
        <div className="panel-denied" style={{ marginBottom: 16 }}>
          <h2>{te("loadTitle")}</h2>
          <p>{error}</p>
        </div>
      )}

      {!result ? (
        !error && <p className="panel-page-lead">{tc("loading")}</p>
      ) : result.data.length === 0 ? (
        <div className="data-table-wrap art-empty">
          <strong>{t("empty.title")}</strong>
          {status || searchTerm ? t("empty.filtered") : t("empty.none")}
        </div>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("table.article")}</th>
                <th>{t("table.language")}</th>
                <th>{t("table.status")}</th>
                <th>{t("table.author")}</th>
                <th>{t("table.publishedAt")}</th>
                <th>{t("table.views")}</th>
                <th>{t("table.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((a) => (
                <tr key={a.id}>
                  <td className="art-cell-title">
                    <strong>{a.title}</strong>
                    <span className="ap-sub">{a.summary}</span>
                    {a.fileAttachmentCount > 0 && (
                      <span className="ap-sub">📎 {t("filesCount", { count: a.fileAttachmentCount })}</span>
                    )}
                  </td>
                  <td>
                    <span className="art-chip art-lang" title={languageLabel(a.language ?? "az")}>
                      {(a.language ?? "az").toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <span className={`art-chip art-chip-${a.status}`}>{statusLabel(a.status)}</span>
                  </td>
                  <td>{a.createdByFullName || tc("emptyValue")}</td>
                  <td>{fmt.date(a.publishedAt)}</td>
                  <td>{a.viewCount}</td>
                  <td>
                    <TableActions>
                      {a.status === "Published" && (
                        <Link
                          className="panel-btn panel-btn-sm"
                          href={`/news/${a.id}`}
                          locale={a.language ?? locale}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {t("actions.view")}
                        </Link>
                      )}
                      {a.status === "Draft" && (
                        <button type="button" className="panel-btn panel-btn-sm panel-btn-primary" disabled={busy} onClick={() => runAction(() => publishArticle(token, a.id))}>
                          {t("actions.publish")}
                        </button>
                      )}
                      <button type="button" className="panel-btn panel-btn-sm" disabled={busy} onClick={() => openEdit(a)}>
                        {tc("edit")}
                      </button>
                      <button type="button" className="panel-btn panel-btn-sm art-danger" disabled={busy} onClick={() => setToDelete(a)}>
                        {tc("delete")}
                      </button>
                    </TableActions>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={page}
            pageCount={result.pageCount}
            onChange={setPage}
            label={
              <>
                {t("pagination", {
                  count: result.totalCount,
                  page: result.page,
                  pages: Math.max(1, result.pageCount),
                })}
              </>
            }
          />
        </div>
      )}

      {editing && (
        <ArticleFormModal
          article={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            refresh();
          }}
        />
      )}

      {toDelete && (
        <Modal title={t("delete.title")} onClose={() => setToDelete(null)}>
          <p>{t("delete.confirm", { title: toDelete.title })}</p>
          <div className="form-actions">
            <button type="button" className="panel-btn" onClick={() => setToDelete(null)}>
              {tc("cancel")}
            </button>
            <button
              type="button"
              className="panel-btn panel-btn-primary art-danger-solid"
              disabled={busy}
              onClick={async () => {
                const id = toDelete.id;
                setToDelete(null);
                await runAction(() => deleteArticle(token, id));
              }}
            >
              {tc("delete")}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
