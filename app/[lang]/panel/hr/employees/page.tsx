import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { IscilerView } from "./IscilerView";

export default async function IscilerPage() {
  const t = await getTranslations("panel.hr.employees.list");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <IscilerView />
      </div>
    </RequireRole>
  );
}
