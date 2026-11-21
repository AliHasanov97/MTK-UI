import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { CompanyProfileView } from "./CompanyProfileView";

export default async function IdareetmePage() {
  const t = await getTranslations("panel.administration.pages.index");
  return (
    <RequireRole allowed={[ROLES.ADMIN]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <CompanyProfileView />
      </div>
    </RequireRole>
  );
}
