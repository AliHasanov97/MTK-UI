import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { OdenisQrafikiView } from "./OdenisQrafikiView";

// ADMIN/ACCOUNTANT only: same scoping as Borclar — the search endpoints aren't
// owner-scoped, so an OWNER role here would see every property's payment history.
export default async function HesabatlarPage() {
  const t = await getTranslations("panel.reports");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <OdenisQrafikiView />
      </div>
    </RequireRole>
  );
}
