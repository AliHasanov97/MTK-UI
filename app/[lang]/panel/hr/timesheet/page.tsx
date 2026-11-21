import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { DavamiyyetView } from "./DavamiyyetView";

export default async function DavamiyyetPage() {
  const t = await getTranslations("panel.hr.timesheet");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <DavamiyyetView />
      </div>
    </RequireRole>
  );
}
