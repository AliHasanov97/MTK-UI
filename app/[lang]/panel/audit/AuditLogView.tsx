"use client";

import { Fragment, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  AUDIT_MODULES,
  searchModuleAuditLogs,
  type AuditModuleKey,
  type AuditSearchResult,
} from "../../lib/api/auditLogs";

import { AuditDiff } from "./AuditDiff";
import { DateInput } from "../../components/DateInput";
import { useErrorMessages } from "../shared/errors";
import { Pagination } from "../shared/ui/Pagination";
import { useAccessToken } from "../shared/hooks/useAccessToken";
import { usePanelFormat } from "../shared/format";

const PAGE_SIZE = 20;

export function AuditLogView() {
  const t = useTranslations("panel.audit");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages();
  const authToken = useAccessToken();
  const [module, setModule] = useState<AuditModuleKey>(AUDIT_MODULES[0].key);
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [result, setResult] = useState<AuditSearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    searchModuleAuditLogs(authToken, module, {
      entityType: entityType || undefined,
      action: action || undefined,
      dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
      dateTo: dateTo ? new Date(`${dateTo}T23:59:59`).toISOString() : undefined,
      page: pageNumber,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        if (cancelled) return;
        setResult(res);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setResult(null);
        setError(errorMessage(err));
      });
    // Modul tez-tez dəyişəndə köhnə cavab yenisini əvəz etməsin.
    return () => {
      cancelled = true;
    };
  }, [authToken, module, entityType, action, dateFrom, dateTo, pageNumber, errorMessage]);

  if (!authToken) return null;

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / result.pageSize)) : 1;
  const resetPage = () => {
    setPageNumber(1);
    setExpandedId(null);
  };

  const mappedLabel = (prefix: string, value: string, fallback: string) =>
    t.has(`${prefix}.${value}`) ? t(`${prefix}.${value}`) : fallback;

  return (
    <div>
      <div className="panel-toolbar">
        <select
          className="panel-select"
          aria-label={t("filters.module")}
          value={module}
          onChange={(e) => {
            setModule(e.target.value as AuditModuleKey);
            setResult(null);
            resetPage();
          }}
        >
          {AUDIT_MODULES.map((m) => (
            <option key={m.key} value={m.key}>
              {mappedLabel("modules", m.key, m.label)}
            </option>
          ))}
        </select>
        <select
          className="panel-select"
          aria-label={t("filters.entity")}
          value={entityType}
          onChange={(e) => {
            setEntityType(e.target.value);
            resetPage();
          }}
        >
          <option value="">{t("allEntities")}</option>
          {AUDIT_ENTITY_TYPES.map((item) => (
            <option key={item.value} value={item.value}>
              {mappedLabel("entities", item.value, item.label)}
            </option>
          ))}
        </select>
        <select
          className="panel-select"
          aria-label={t("filters.action")}
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            resetPage();
          }}
        >
          <option value="">{t("allActions")}</option>
          {AUDIT_ACTIONS.map((a) => (
            <option key={a.value} value={a.value}>
              {mappedLabel("actions", a.value, a.label)}
            </option>
          ))}
        </select>
        <DateInput
          aria-label={t("filters.dateFrom")}
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            resetPage();
          }}
        />
        <DateInput
          aria-label={t("filters.dateTo")}
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            resetPage();
          }}
        />
      </div>

      {error && (
        <div className="panel-denied" style={{ marginBottom: 16 }}>
          <h2>{te("loadTitle")}</h2>
          <p>{error}</p>
        </div>
      )}

      {!result ? (
        !error && <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("table.date")}</th>
                <th>{t("table.entity")}</th>
                <th>{t("table.action")}</th>
                <th>{t("table.user")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {result.rows.length === 0 && (
                <tr>
                  <td colSpan={5}>{t("empty")}</td>
                </tr>
              )}
              {result.rows.map((log) => {
                const isOpen = expandedId === log.id;
                return (
                  <Fragment key={log.id}>
                    <tr
                      className="data-table-row-clickable"
                      onClick={() => setExpandedId(isOpen ? null : log.id)}
                    >
                      <td>{fmt.dateTime(log.timestamp)}</td>
                      <td>{mappedLabel("entities", log.entityType, log.entityType)}</td>
                      <td>{mappedLabel("actions", log.action, log.action)}</td>
                      <td>{log.userLabel ?? tc("emptyValue")}</td>
                      <td>{isOpen ? "▲" : "▼"}</td>
                    </tr>
                    {isOpen && (
                      <tr>
                        <td colSpan={5} className="data-table-subrow">
                          <p style={{ margin: "0 0 8px", fontSize: 12, color: "var(--muted, #6b7280)" }}>
                            {t("entityTypeLine", { type: log.entityType })} · ID: <code>{log.entityId}</code>
                          </p>
                          <AuditDiff oldValues={log.oldValues} newValues={log.newValues} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          <Pagination
            page={pageNumber}
            pageCount={totalPages}
            onChange={setPageNumber}
            label={
              <>
                {t("pagination", { count: result.totalCount, page: result.page, pages: totalPages })}
              </>
            }
          />
        </div>
      )}
    </div>
  );
}
