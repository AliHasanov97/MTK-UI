import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { PageHeader } from "../../shared/ui/PageHeader";
import { CixarislarView } from "./CixarislarView";

export default async function CixarislarPage() {
  const t = await getTranslations("panel.inventory");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader title={t("pages.issues.title")} actions={<span className="ledger-badge">{t("pages.issues.badge")}</span>}>
          {t("pages.issues.lead")}
        </PageHeader>
        <CixarislarView />
      </div>
    </RequireRole>
  );
}
