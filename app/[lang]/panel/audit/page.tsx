import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { AuditLogView } from "./AuditLogView";

export default async function AuditPage() {
  const t = await getTranslations("panel.audit.pages.log");
  return (
    <RequireRole allowed={[ROLES.ADMIN]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <AuditLogView />
      </div>
    </RequireRole>
  );
}
