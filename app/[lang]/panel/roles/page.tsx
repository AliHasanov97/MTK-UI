import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { RolesView } from "./RolesView";

export default async function RollarPage() {
  const t = await getTranslations("panel.roles.pages.list");
  return (
    <RequireRole allowed={[ROLES.ADMIN]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <RolesView />
      </div>
    </RequireRole>
  );
}
