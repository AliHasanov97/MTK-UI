import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { MuqavilelerView } from "./MuqavilelerView";

export default async function MuqavilelerPage() {
  const t = await getTranslations("panel.contracts");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.OWNER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <MuqavilelerView />
      </div>
    </RequireRole>
  );
}
