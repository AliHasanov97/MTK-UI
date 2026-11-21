import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { PageHeader } from "../../shared/ui/PageHeader";
import { MateriallarView } from "./MateriallarView";

export default async function MateriallarPage() {
  const t = await getTranslations("panel.inventory");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader title={t("pages.materials.title")} actions={<span className="ledger-badge">{t("pages.materials.badge")}</span>}>
          {t("pages.materials.lead")}
        </PageHeader>
        <MateriallarView />
      </div>
    </RequireRole>
  );
}
