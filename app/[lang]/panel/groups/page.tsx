import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { GroupsView } from "./GroupsView";

export default async function QruplarPage() {
  const t = await getTranslations("panel.groups.pages.list");
  return (
    <RequireRole allowed={[ROLES.ADMIN]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <GroupsView />
      </div>
    </RequireRole>
  );
}
