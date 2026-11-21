import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { GaragesView } from "./GaragesView";

export default async function QarajlarPage() {
  const t = await getTranslations("panel.buildings.pages.garages");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <GaragesView />
      </div>
    </RequireRole>
  );
}
