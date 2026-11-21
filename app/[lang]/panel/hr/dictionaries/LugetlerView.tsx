"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "../../../lib/auth/AuthContext";
import {
  INSTITUTION_TYPES,
  createInstitution,
  createJob,
  deleteInstitution,
  deleteJob,
  optionLabel,
  searchInstitutions,
  searchJobs,
  updateInstitution,
  updateJob,
  type EducationalInstitution,
  type Job,
} from "../../../lib/api/hr";
import { Modal } from "../../Modal";
import { Pagination } from "../Pagination";
import { PAGE_SIZE } from "../shared";
import { useConfirm } from "../../../components/ConfirmDialog";
import { useDebouncedValue } from "../../shared/hooks/useDebouncedValue";
import { useErrorMessages } from "../../shared/errors";
import { FormActions } from "../../shared/ui/FormActions";

type Section = "jobs" | "institutions";

/** Ad üzrə axtarış, səhifələmə və yükləmə vəziyyəti olan sadə lüğət siyahısı. */
function useCatalog<T extends { id: string }>(
  load: (token: string, params: { searchTerm?: string; page: number; pageSize: number }) => Promise<{
    data: T[];
    totalCount: number;
    pageCount: number;
  }>,
) {
  const auth = useAuth();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [items, setItems] = useState<T[] | null>(null);
  const [totalCount, setTotalCount] = useState<number | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const searchTerm = useDebouncedValue(searchInput.trim(), 350);

  const [prevTerm, setPrevTerm] = useState(searchTerm);
  if (searchTerm !== prevTerm) {
    setPrevTerm(searchTerm);
    setPageNumber(1);
  }

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    load(auth.accessToken, { searchTerm: searchTerm || undefined, page: pageNumber - 1, pageSize: PAGE_SIZE })
      .then((res) => {
        setItems(res.data);
        setTotalCount(res.totalCount);
        setPageCount(res.pageCount);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
    // `load` modul səviyyəsində sabit funksiyadır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth, searchTerm, pageNumber, reloadKey, errorMessage]);

  return {
    items,
    totalCount,
    pageCount,
    error,
    setError,
    searchInput,
    setSearchInput,
    searchTerm,
    pageNumber,
    setPageNumber,
    reload: () => setReloadKey((k) => k + 1),
  };
}

const loadJobs = (token: string, p: { searchTerm?: string; page: number; pageSize: number }) =>
  searchJobs(token, { ...p, sortCriteria: { columnName: "Name", direction: 0 } });
const loadInstitutions = (token: string, p: { searchTerm?: string; page: number; pageSize: number }) =>
  searchInstitutions(token, { ...p, sortCriteria: { columnName: "Name", direction: 0 } });

const SECTIONS: { key: Section; icon: string }[] = [
  { key: "jobs", icon: "◈" },
  { key: "institutions", icon: "◎" },
];

export function LugetlerView() {
  const auth = useAuth();
  const t = useTranslations("panel.hr.dictionaries");
  const tc = useTranslations("panel.common");
  const locale = useLocale();
  const confirm = useConfirm();
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [section, setSection] = useState<Section>("jobs");
  const jobs = useCatalog<Job>(loadJobs);
  const institutions = useCatalog<EducationalInstitution>(loadInstitutions);
  const [editingJob, setEditingJob] = useState<Job | "new" | null>(null);
  const [editingInst, setEditingInst] = useState<EducationalInstitution | "new" | null>(null);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  const institutionTypeLabel = (value: number | null | undefined) =>
    value !== null && value !== undefined && t.has(`institutionTypes.${value}`)
      ? t(`institutionTypes.${value}`)
      : optionLabel(INSTITUTION_TYPES, value);

  const counts: Record<Section, number | null> = {
    jobs: jobs.searchTerm ? null : jobs.totalCount,
    institutions: institutions.searchTerm ? null : institutions.totalCount,
  };
  const active = SECTIONS.find((s) => s.key === section)!;
  const activeTitle = t(`sections.${active.key}.title`);
  const c = section === "jobs" ? jobs : institutions;

  async function handleDeleteJob(job: Job) {
    if (!(await confirm(t("confirmDeleteJob", { name: job.name })))) return;
    try {
      await deleteJob(accessToken, job.id);
      jobs.reload();
    } catch (err) {
      jobs.setError(errorMessage(err));
    }
  }

  async function handleDeleteInstitution(item: EducationalInstitution) {
    if (!(await confirm(t("confirmDeleteInstitution", { name: item.name })))) return;
    try {
      await deleteInstitution(accessToken, item.id);
      institutions.reload();
    } catch (err) {
      institutions.setError(errorMessage(err));
    }
  }

  return (
    <div className="lg-layout">
      <nav className="lg-nav" aria-label={t("navAria")}>
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            type="button"
            className={`lg-nav-item ${section === s.key ? "active" : ""}`}
            aria-current={section === s.key}
            onClick={() => setSection(s.key)}
          >
            <span className="lg-nav-icon">{s.icon}</span>
            <span className="lg-nav-text">
              <strong>{t(`sections.${s.key}.title`)}</strong>
              <small>{t(`sections.${s.key}.hint`)}</small>
            </span>
            {counts[s.key] !== null && <span className="lg-count">{counts[s.key]}</span>}
          </button>
        ))}
      </nav>

      <section className="lg-panel">
        <header className="lg-panel-head">
          <div>
            <h2>{activeTitle}</h2>
            <p>{t(`sections.${active.key}.hint`)}</p>
          </div>
          <button
            type="button"
            className="panel-btn panel-btn-primary"
            onClick={() => (section === "jobs" ? setEditingJob("new") : setEditingInst("new"))}
          >
            + {section === "jobs" ? t("newJob") : t("newInstitution")}
          </button>
        </header>

        <div className="lg-search">
          <input
            type="search"
            placeholder={section === "jobs" ? t("searchJobs") : t("searchInstitutions")}
            value={c.searchInput}
            onChange={(e) => c.setSearchInput(e.target.value)}
          />
          {c.totalCount !== null && c.searchTerm && (
            <span className="lg-found">{t("resultsCount", { count: c.totalCount })}</span>
          )}
        </div>

        {c.error && (
          <p className="ledger-alert" role="alert">
            {c.error}
          </p>
        )}

        {!c.items ? (
          <p className="panel-page-lead">{tc("loading")}</p>
        ) : c.items.length === 0 ? (
          <div className="hr-empty">
            <strong>
              {c.searchTerm
                ? t("noResults")
                : section === "jobs"
                  ? t("jobsEmptyTitle")
                  : t("institutionsEmptyTitle")}
            </strong>
            <span>{c.searchTerm ? t("changeSearch") : t("emptyHint")}</span>
          </div>
        ) : (
          <ul className="lg-list">
            {section === "jobs"
              ? jobs.items!.map((j) => (
                  <li key={j.id} className="lg-row">
                    <span className="lg-avatar">{initial(j.name, locale)}</span>
                    <span className="lg-name">{j.name}</span>
                    <RowActions onEdit={() => setEditingJob(j)} onDelete={() => handleDeleteJob(j)} />
                  </li>
                ))
              : institutions.items!.map((i) => (
                  <li key={i.id} className="lg-row">
                    <span className="lg-avatar lg-avatar-alt">{initial(i.name, locale)}</span>
                    <span className="lg-name">{i.name}</span>
                    <span className="panel-role-tag">{institutionTypeLabel(i.type)}</span>
                    <RowActions onEdit={() => setEditingInst(i)} onDelete={() => handleDeleteInstitution(i)} />
                  </li>
                ))}
          </ul>
        )}

        {c.items && c.items.length > 0 && (
          <Pagination page={c.pageNumber} pageCount={c.pageCount} totalCount={c.totalCount ?? 0} onChange={c.setPageNumber} />
        )}
      </section>

      {editingJob && (
        <CatalogModal
          title={editingJob === "new" ? t("newJob") : t("editJob")}
          nameLabel={t("jobName")}
          initialName={editingJob === "new" ? "" : editingJob.name}
          onClose={() => setEditingJob(null)}
          onSave={async (name) => {
            if (editingJob === "new") await createJob(accessToken, name);
            else await updateJob(accessToken, editingJob.id, name);
            setEditingJob(null);
            jobs.reload();
          }}
        />
      )}
      {editingInst && (
        <CatalogModal
          title={editingInst === "new" ? t("newInstitution") : t("editInstitution")}
          nameLabel={t("institutionName")}
          initialName={editingInst === "new" ? "" : editingInst.name}
          withType
          initialType={editingInst === "new" ? 1 : editingInst.type}
          onClose={() => setEditingInst(null)}
          onSave={async (name, type) => {
            const body = { name, type: type ?? 1 };
            if (editingInst === "new") await createInstitution(accessToken, body);
            else await updateInstitution(accessToken, editingInst.id, body);
            setEditingInst(null);
            institutions.reload();
          }}
        />
      )}
    </div>
  );
}

const initial = (name: string, locale: string) => (name.trim()[0] ?? "?").toLocaleUpperCase(locale);

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const tc = useTranslations("panel.common");
  return (
    <span className="lg-actions">
      <button type="button" className="panel-btn panel-btn-sm" onClick={onEdit}>
        {tc("edit")}
      </button>
      <button type="button" className="panel-btn panel-btn-sm panel-btn-danger" onClick={onDelete}>
        {tc("delete")}
      </button>
    </span>
  );
}

function CatalogModal({
  title,
  nameLabel,
  initialName,
  withType,
  initialType,
  onClose,
  onSave,
}: {
  title: string;
  nameLabel: string;
  initialName: string;
  withType?: boolean;
  initialType?: number;
  onClose: () => void;
  onSave: (name: string, type?: number) => Promise<void>;
}) {
  const t = useTranslations("panel.hr.dictionaries");
  const tc = useTranslations("panel.common");
  const errorMessage = useErrorMessages({ parseJsonBody: true });
  const [name, setName] = useState(initialName);
  const [type, setType] = useState(initialType ?? 1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave(name.trim(), withType ? type : undefined);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="cat-name">{nameLabel}</label>
          <input id="cat-name" required autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        {withType && (
          <div className="form-field">
            <span className="cal-label">{tc("type")}</span>
            <div className="cal-sched" role="radiogroup" aria-label={tc("type")}>
              {INSTITUTION_TYPES.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={type === o.value}
                  className={type === o.value ? "active" : ""}
                  onClick={() => setType(o.value)}
                >
                  {t.has(`institutionTypes.${o.value}`) ? t(`institutionTypes.${o.value}`) : o.label}
                </button>
              ))}
            </div>
          </div>
        )}
        {error && <p className="form-error">{error}</p>}
        <FormActions onCancel={onClose} saving={saving} disabled={!name.trim()} />
      </form>
    </Modal>
  );
}
