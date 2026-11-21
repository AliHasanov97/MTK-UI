import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { BinaSiyahisiView } from "./BinaSiyahisiView";

export default async function BinaSiyahisiPage() {
  const t = await getTranslations("panel.buildings.pages.buildingList");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <BinaSiyahisiView />
      </div>
    </RequireRole>
  );
}
