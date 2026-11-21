import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { VacationPaysView } from "./VacationPaysView";

export default async function VacationPaysPage() {
  const t = await getTranslations("panel.finance.vacationPays");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.ACCOUNTANT, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">
          {t("lead")}
        </p>
        <VacationPaysView />
      </div>
    </RequireRole>
  );
}
