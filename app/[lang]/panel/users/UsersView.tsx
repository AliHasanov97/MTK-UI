"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { ROLE_LABELS, roleLabel, type Role } from "../../lib/auth/roleConstants";
import {
  assignRolesToUser,
  deleteUser,
  getUserRoles,
  listRoles,
  registerUser,
  removeRolesFromUser,
  searchUsers,
  updateUser,
  type Role as ApiRole,
  type SearchUsersResult,
  type UserSummary,
} from "../../lib/api/identity";
import { Modal } from "../Modal";
import { useErrorMessages } from "../shared/errors";
import { Pagination } from "../shared/ui/Pagination";
import { FormActions } from "../shared/ui/FormActions";
import { TableActions } from "../shared/ui/TableActions";

const PAGE_SIZE = 10;

export function UsersView() {
  const t = useTranslations("panel.users");
  const tc = useTranslations("panel.common");
  const te = useTranslations("panel.errors");
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [pageNumber, setPageNumber] = useState(1);
  const [result, setResult] = useState<SearchUsersResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editingUser, setEditingUser] = useState<UserSummary | null>(null);
  const [rolesUser, setRolesUser] = useState<UserSummary | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserSummary | null>(null);

  const load = useCallback(() => {
    if (auth.status !== "authenticated") return;
    searchUsers(auth.accessToken, {
      searchTerm: searchTerm || undefined,
      pageNumber,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        setResult(res);
        setError(null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [auth, searchTerm, pageNumber, errorMessage]);

  useEffect(() => {
    load();
  }, [load]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleDelete() {
    if (!deletingUser) return;
    try {
      await deleteUser(accessToken, deletingUser.id);
      setDeletingUser(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
      setDeletingUser(null);
    }
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.totalCount / result.pageSize)) : 1;
  const statusLabel = (value: string) =>
    t.has(`status.${value}`) ? t(`status.${value}`) : value;

  return (
    <div>
      <div className="panel-toolbar">
        <input
          className="panel-search"
          placeholder={t("searchPlaceholder")}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setPageNumber(1);
          }}
        />
        <button type="button" className="panel-btn panel-btn-primary" onClick={() => setShowCreate(true)}>
          {t("newUser")}
        </button>
      </div>

      {error && (
        <div className="panel-denied" style={{ marginBottom: 16 }}>
          <h2>{te("loadTitle")}</h2>
          <p>{error}</p>
        </div>
      )}

      {!result ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("table.fullName")}</th>
                <th>{t("table.email")}</th>
                <th>{t("table.phone")}</th>
                <th>{t("table.status")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {result.users.length === 0 && (
                <tr>
                  <td colSpan={5}>{t("empty")}</td>
                </tr>
              )}
              {result.users.map((user) => (
                <tr key={user.id}>
                  <td>
                    {user.firstName} {user.lastName}
                  </td>
                  <td>{user.email}</td>
                  <td>{user.phoneNumber ?? tc("emptyValue")}</td>
                  <td>
                    <span className="panel-role-tag">{statusLabel(user.status)}</span>
                  </td>
                  <td>
                    <TableActions>
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm"
                        onClick={() => setRolesUser(user)}
                      >
                        {t("actions.roles")}
                      </button>
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm"
                        onClick={() => setEditingUser(user)}
                      >
                        {tc("edit")}
                      </button>
                      <button
                        type="button"
                        className="panel-btn panel-btn-sm panel-btn-danger"
                        onClick={() => setDeletingUser(user)}
                      >
                        {tc("delete")}
                      </button>
                    </TableActions>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={pageNumber}
            pageCount={totalPages}
            onChange={setPageNumber}
            label={<>{t("pagination", { count: result.totalCount, page: result.pageNumber, pages: totalPages })}</>}
          />
        </div>
      )}

      {showCreate && (
        <UserFormModal
          mode="create"
          onClose={() => setShowCreate(false)}
          onSaved={() => {
            setShowCreate(false);
            load();
          }}
        />
      )}

      {editingUser && (
        <UserFormModal
          mode="edit"
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSaved={() => {
            setEditingUser(null);
            load();
          }}
        />
      )}

      {rolesUser && <UserRolesModal user={rolesUser} onClose={() => setRolesUser(null)} />}

      {deletingUser && (
        <Modal title={t("delete.title")} onClose={() => setDeletingUser(null)}>
          <p className="panel-page-lead">
            {t("delete.confirm", { name: `${deletingUser.firstName} ${deletingUser.lastName}` })}
          </p>
          <div className="form-actions">
            <button type="button" className="panel-btn" onClick={() => setDeletingUser(null)}>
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

function UserFormModal({
  mode,
  user,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  user?: UserSummary;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("panel.users.form");
  const auth = useAuth();
  const errorMessage = useErrorMessages();
  const [email, setEmail] = useState(mode === "edit" && user ? user.email : "");
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (mode === "create") {
        await registerUser(accessToken, {
          email,
          firstName,
          lastName,
          password,
          phoneNumber: phoneNumber || null,
        });
      } else if (user) {
        await updateUser(accessToken, user.id, {
          firstName,
          lastName,
          phoneNumber: phoneNumber || null,
        });
      }
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={mode === "create" ? t("createTitle") : t("editTitle")} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}
        {mode === "create" && (
          <div className="form-field">
            <label htmlFor="user-email">{t("email")}</label>
            <input
              id="user-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        )}
        <div className="form-row">
          <div className="form-field">
            <label htmlFor="user-firstname">{t("firstName")}</label>
            <input
              id="user-firstname"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="user-lastname">{t("lastName")}</label>
            <input
              id="user-lastname"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="user-phone">{t("phone")}</label>
          <input
            id="user-phone"
            value={phoneNumber ?? ""}
            onChange={(e) => setPhoneNumber(e.target.value)}
          />
        </div>
        {mode === "create" && (
          <div className="form-field">
            <label htmlFor="user-password">{t("password")}</label>
            <input
              id="user-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        )}
        <FormActions onCancel={onClose} saving={saving} />
      </form>
    </Modal>
  );
}

function UserRolesModal({ user, onClose }: { user: UserSummary; onClose: () => void }) {
  const t = useTranslations("panel.users.roles");
  const tc = useTranslations("panel.common");
  const locale = useLocale();
  const errorMessage = useErrorMessages();
  const auth = useAuth();
  const [allRoles, setAllRoles] = useState<ApiRole[] | null>(null);
  const [originalRoleNames, setOriginalRoleNames] = useState<string[]>([]);
  const [selectedRoleNames, setSelectedRoleNames] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (auth.status !== "authenticated") return;
    Promise.all([listRoles(auth.accessToken), getUserRoles(auth.accessToken, user.id)])
      .then(([roles, userRoles]) => {
        setAllRoles(roles);
        const names = userRoles.directRoles.map((r) => r.name);
        setOriginalRoleNames(names);
        setSelectedRoleNames(names);
      })
      .catch((err) => setError(errorMessage(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  if (auth.status !== "authenticated") return null;
  const accessToken = auth.accessToken;

  function toggleRole(name: string) {
    setSelectedRoleNames((prev) =>
      prev.includes(name) ? prev.filter((r) => r !== name) : [...prev, name],
    );
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const toAdd = selectedRoleNames.filter((r) => !originalRoleNames.includes(r));
    const toRemove = originalRoleNames.filter((r) => !selectedRoleNames.includes(r));
    try {
      if (toAdd.length > 0) await assignRolesToUser(accessToken, user.id, toAdd);
      if (toRemove.length > 0) await removeRolesFromUser(accessToken, user.id, toRemove);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const roleName = (name: string) =>
    Object.prototype.hasOwnProperty.call(ROLE_LABELS, name) ? roleLabel(name as Role, locale) : name;

  return (
    <Modal title={t("title", { name: `${user.firstName} ${user.lastName}` })} onClose={onClose}>
      {error && <p className="form-error">{error}</p>}
      {!allRoles ? (
        <p className="panel-page-lead">{tc("loading")}</p>
      ) : (
        <div className="checkbox-list">
          {allRoles.map((role) => (
            <label key={role.name}>
              <input
                type="checkbox"
                checked={selectedRoleNames.includes(role.name)}
                onChange={() => toggleRole(role.name)}
              />
              {roleName(role.name)}
            </label>
          ))}
        </div>
      )}
      <div className="form-actions">
        <button type="button" className="panel-btn" onClick={onClose}>
          {tc("cancel")}
        </button>
        <button type="button" className="panel-btn panel-btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? tc("saving") : tc("save")}
        </button>
      </div>
    </Modal>
  );
}
