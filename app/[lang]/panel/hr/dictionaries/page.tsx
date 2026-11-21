import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { LugetlerView } from "./LugetlerView";

export default async function LugetlerPage() {
  const t = await getTranslations("panel.hr.dictionaries");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <LugetlerView />
      </div>
    </RequireRole>
  );
}
