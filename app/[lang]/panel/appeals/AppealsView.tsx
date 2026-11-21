"use client";

import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { hasAnyRole, ROLES } from "../../lib/auth/roleConstants";
import { QueryComparisonType, SortDirection, type QueryFilter } from "../../lib/api/buildings";
import {
  searchAppeals,
  AppealStatus,
  AppealCategory,
  AppealPriority,
  appealPriorityClass,
  appealStatusClass,
  type SearchAppealsResult,
} from "../../lib/api/appeals";
import { CreateAppealModal } from "./CreateAppealModal";
import "./appeals.css";
import { EntityLink, entityHref, useOwnerIdsByUser } from "../EntityLinks";
import { useErrorMessages } from "../shared/errors";
import { usePanelFormat } from "../shared/format";
import { Pagination } from "../shared/ui/Pagination";

const PAGE_SIZE = 15;
const STATUS_TABS = Object.values(AppealStatus).filter((v): v is AppealStatus => typeof v === "number");
const CATEGORY_TABS = Object.values(AppealCategory).filter((v): v is AppealCategory => typeof v === "number");
const PRIORITY_TABS = Object.values(AppealPriority).filter((v): v is AppealPriority => typeof v === "number");

export function AppealsView() {
  const t = useTranslations("panel.appeals");
  const fmt = usePanelFormat();
  const errorMessage = useErrorMessages({ denied: t("denied.list") });
  const auth = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState<AppealStatus | "">("");
  const [category, setCategory] = useState<AppealCategory | "">("");
  const [priority, setPriority] = useState<AppealPriority | "">("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<SearchAppealsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const isStaff = auth.status === "authenticated" && hasAnyRole(auth.user.roles, [ROLES.ADMIN, ROLES.BUILDING_MANAGER]);
  const submitterOwnerIds = useOwnerIdsByUser(
    auth.status === "authenticated" ? auth.accessToken : "",
    result?.appeals.map((a) => a.submitterId) ?? [],
    isStaff,
  );

  const statusLabel = (value: number) => (t.has(`status.${value}`) ? t(`status.${value}`) : String(value));
  const categoryLabel = (value: number) => (t.has(`category.${value}`) ? t(`category.${value}`) : String(value));
  const priorityLabel = (value: number) => (t.has(`priority.${value}`) ? t(`priority.${value}`) : String(value));

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    let cancelled = false;

    const filters: QueryFilter[] = [];
    if (status !== "") filters.push({ columnName: "Status", comparison: QueryComparisonType.Equals, value: status });
    if (category !== "") filters.push({ columnName: "Category", comparison: QueryComparisonType.Equals, value: category });
    if (priority !== "") filters.push({ columnName: "Priority", comparison: QueryComparisonType.Equals, value: priority });

    searchAppeals(auth.accessToken, {
      filters: filters.length ? filters : null,
      sortCriteria: { columnName: "CreatedAt", direction: SortDirection.Descending },
      page,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        if (cancelled) return;
        setResult(res);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(errorMessage(err));
      });

    return () => {
      cancelled = true;
    };
  }, [auth, category, page, priority, status]);

  if (auth.status !== "authenticated") return null;

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / result.pageSize)) : 1;
  const hasFilters = status !== "" || category !== "" || priority !== "";
  const resetPage = () => setPage(1);

  return (
    <div className="panel-page">
      <div className="ap-head">
        <div>
          <h1>{isStaff ? t("title") : t("titleMine")}</h1>
          <p className="panel-page-lead">
            {isStaff ? t("leadStaff") : t("leadOwner")}
          </p>
        </div>
        <button type="button" className="panel-btn panel-btn-primary" onClick={() => setShowCreate(true)}>
          {t("newAppeal")}
        </button>
      </div>

      <div className="ap-tabs" role="tablist" aria-label={t("statusAria")}>
        <button type="button" className={status === "" ? "ap-tab active" : "ap-tab"} onClick={() => { setStatus(""); resetPage(); }}>
          {t("all")}
        </button>
        {STATUS_TABS.map((s) => (
          <button
            key={s}
            type="button"
            className={status === s ? "ap-tab active" : "ap-tab"}
            onClick={() => {
              setStatus(s);
              resetPage();
            }}
          >
            {statusLabel(s)}
          </button>
        ))}
      </div>

      <div className="panel-toolbar">
        <select
          className="panel-select"
          aria-label={t("columns.category")}
          value={category}
          onChange={(e) => {
            setCategory(e.target.value === "" ? "" : (Number(e.target.value) as AppealCategory));
            resetPage();
          }}
        >
          <option value="">{t("allCategories")}</option>
          {CATEGORY_TABS.map((value) => (
            <option key={value} value={value}>
              {categoryLabel(value)}
            </option>
          ))}
        </select>
        <select
          className="panel-select"
          aria-label={t("columns.priority")}
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value === "" ? "" : (Number(e.target.value) as AppealPriority));
            resetPage();
          }}
        >
          <option value="">{t("allPriorities")}</option>
          {PRIORITY_TABS.map((value) => (
            <option key={value} value={value}>
              {priorityLabel(value)}
            </option>
          ))}
        </select>
        {hasFilters && (
          <button
            type="button"
            className="panel-btn"
            onClick={() => {
              setStatus("");
              setCategory("");
              setPriority("");
              resetPage();
            }}
          >
            {t("clearFilters")}
          </button>
        )}
      </div>

      {error && (
        <div className="panel-denied" style={{ marginBottom: 16 }}>
          <h2>{t("errorTitle")}</h2>
          <p>{error}</p>
        </div>
      )}

      {!result ? (
        !error && <p className="panel-page-lead">{t("loading")}</p>
      ) : result.appeals.length === 0 ? (
        <div className="data-table-wrap ap-empty">
          <strong>{hasFilters ? t("emptyFilteredTitle") : t("emptyTitle")}</strong>
          {hasFilters
            ? t("emptyFilteredText")
            : isStaff
              ? t("emptyStaffText")
              : t("emptyOwnerText")}
          {!hasFilters && !isStaff && (
            <div>
              <button type="button" className="panel-btn panel-btn-primary" onClick={() => setShowCreate(true)}>
                {t("sendFirst")}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("columns.appeal")}</th>
                <th>{t("columns.category")}</th>
                <th>{t("columns.status")}</th>
                <th>{t("columns.priority")}</th>
                {isStaff && <th>{t("columns.submitter")}</th>}
                <th>{t("columns.comments")}</th>
                <th>{t("columns.date")}</th>
              </tr>
            </thead>
            <tbody>
              {result.appeals.map((a) => (
                <tr key={a.id} className="ap-row" onClick={() => router.push(`/panel/appeals/${a.id}`)}>
                  <td>
                    <Link href={`/panel/appeals/${a.id}`} className="ap-title" onClick={(e) => e.stopPropagation()}>
                      {a.title}
                    </Link>
                  </td>
                  <td>{categoryLabel(a.category)}</td>
                  <td>
                    <span className={appealStatusClass(a.status)}>{statusLabel(a.status)}</span>
                  </td>
                  <td>
                    <span className={appealPriorityClass(a.priority)}>{priorityLabel(a.priority)}</span>
                  </td>
                  {isStaff && (
                    <td>
                      <EntityLink
                        href={submitterOwnerIds[a.submitterId] ? entityHref.owner(submitterOwnerIds[a.submitterId]!) : null}
                      >
                        {a.submitterName}
                      </EntityLink>
                    </td>
                  )}
                  <td>{a.commentsCount}</td>
                  <td>{fmt.date(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={page}
            pageCount={totalPages}
            onChange={setPage}
            label={<>{t("pagination", { count: result.totalCount, page: result.page, pages: totalPages })}</>}
          />
        </div>
      )}

      {showCreate && (
        <CreateAppealModal
          onClose={() => setShowCreate(false)}
          onCreated={(id) => {
            setShowCreate(false);
            router.push(`/panel/appeals/${id}`);
          }}
        />
      )}
    </div>
  );
}
