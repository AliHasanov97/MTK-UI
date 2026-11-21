import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { ErizelerView } from "./ErizelerView";

export default async function ErizelerPage() {
  const t = await getTranslations("panel.hr.requests");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <ErizelerView />
      </div>
    </RequireRole>
  );
}
