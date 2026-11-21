import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { TeqvimView } from "./TeqvimView";

export default async function TeqvimPage() {
  const t = await getTranslations("panel.hr.calendar");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <TeqvimView />
      </div>
    </RequireRole>
  );
}
