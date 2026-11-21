"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { ROLE_LABELS, roleLabel, type Role as AppRole } from "../../lib/auth/roleConstants";
import { createRole, deleteRole, listRoles, type Role } from "../../lib/api/identity";
import { Modal } from "../Modal";
import { useErrorMessages } from "../shared/errors";
import { FormActions } from "../shared/ui/FormActions";
import { TableActions } from "../shared/ui/TableActions";

export function RolesView() {
  const t = useTranslations("panel.roles");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const locale = useLocale();
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const [roles, setRoles] = useState<Role[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [deletingRole, setDeletingRole] = useState<Role | null>(null);

  function load() {
    if (auth.status !== "authenticated") return;
    listRoles(auth.accessToken)
      .then((res) => {
        setRoles(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.status]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleDelete() {
    if (!deletingRole) return;
    try {
      await deleteRole(accessToken, deletingRole.name);
      setDeletingRole(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
      setDeletingRole(null);
    }
  }

  const visibleRoles = roles?.filter((r) =>
    r.name.toLowerCase().includes(filter.toLowerCase()),
  );

  const roleName = (name: string) =>
    Object.prototype.hasOwnProperty.call(ROLE_LABELS, name) ? roleLabel(name as AppRole, locale) : name;
  const roleTypeLabel = (value: string) =>
    t.has(`roleTypes.${value}`) ? t(`roleTypes.${value}`) : value;

  return (
    <div>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("searchPlaceholder")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <button type="button" className="panel-btn panel-btn-primary" onClick={() => setShowCreate(true)}>
          {t("newRole")}
        </button>
      </div>

      {error && (
        <div className="panel-denied" style={{ marginBottom: 16 }}>
          <h2>{te("loadTitle")}</h2>
          <p>{error}</p>
        </div>
      )}

      {!visibleRoles ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("table.name")}</th>
                <th>{t("table.description")}</th>
                <th>{t("table.type")}</th>
                <th>{t("table.active")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visibleRoles.length === 0 && (
                <tr>
                  <td colSpan={5}>{t("empty")}</td>
                </tr>
              )}
              {visibleRoles.map((role) => (
                <tr key={role.name}>
                  <td>{roleName(role.name)}</td>
                  <td>{role.description ?? tc("emptyValue")}</td>
                  <td>{roleTypeLabel(role.roleType)}</td>
                  <td>
                    <span className="panel-role-tag">
                      {role.isActive ? t("active") : t("inactive")}
                    </span>
                  </td>
                  <td>
                    <TableActions>
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm panel-btn-danger"
                        onClick={() => setDeletingRole(role)}
                      >
                        {tc("delete")}
                      </button>
                    </TableActions>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <CreateRoleModal
          onClose={() => setShowCreate(false)}
          onSaved={() => {
            setShowCreate(false);
            load();
          }}
        />
      )}

      {deletingRole && (
        <Modal title={t("delete.title")} onClose={() => setDeletingRole(null)}>
          <p className="panel-page-lead">
            {t("delete.confirm", { name: roleName(deletingRole.name) })}
          </p>
          <div className="form-actions">
            <button type="button" className="panel-btn" onClick={() => setDeletingRole(null)}>
              {tc("cancel")}
            </button>
            <button type="button" className="panel-btn panel-btn-danger" onClick={handleDelete}>
              {tc("delete")}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function CreateRoleModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const t = useTranslations("panel.roles.form");
  const auth = useAuth();
  const errorMessage = useErrorMessages();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createRole(accessToken, { name, description: description || null });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={t("title")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        <div className="form-field">
          <label htmlFor="role-name">{t("name")}</label>
          <input id="role-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="role-description">{t("description")}</label>
          <input
            id="role-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <FormActions onCancel={onClose} saving={saving} />
      </form>
    </Modal>
  );
}
