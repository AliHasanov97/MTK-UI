import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { BuildingsView } from "./BuildingsView";

export default async function BinalarPage() {
  const t = await getTranslations("panel.buildings.pages.apartments");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <BuildingsView />
      </div>
    </RequireRole>
  );
}
