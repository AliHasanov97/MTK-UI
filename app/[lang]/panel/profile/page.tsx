import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { ProfilView } from "./ProfilView";

export default async function ProfilPage() {
  const t = await getTranslations("panel.profile.pages.profile");
  return (
    <RequireRole allowed={[ROLES.OWNER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <ProfilView />
      </div>
    </RequireRole>
  );
}
