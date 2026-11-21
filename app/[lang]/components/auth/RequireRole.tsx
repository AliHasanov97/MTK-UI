"use client";

import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "../../lib/auth/AuthContext";
import { hasAnyRole, type Role } from "../../lib/auth/roles";
import { roleLabel } from "../../lib/auth/roleConstants";

export function RequireRole({
  allowed,
  children,
}: {
  allowed: Role[];
  children: React.ReactNode;
}) {
  const auth = useAuth();
  const t = useTranslations("panel.errors");
  const locale = useLocale();

  if (auth.status !== "authenticated") return null;

  if (!hasAnyRole(auth.user.roles, allowed)) {
    return (
      <div className="panel-denied">
        <h2>{t("deniedTitle")}</h2>
        <p>{t("deniedRoles", { roles: allowed.map((role) => roleLabel(role, locale)).join(", ") })}</p>
      </div>
    );
  }

  return <>{children}</>;
}
