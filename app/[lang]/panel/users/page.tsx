import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { UsersView } from "./UsersView";

export default async function IstifadecilerPage() {
  const t = await getTranslations("panel.users.pages.list");
  return (
    <RequireRole allowed={[ROLES.ADMIN]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <UsersView />
      </div>
    </RequireRole>
  );
}
