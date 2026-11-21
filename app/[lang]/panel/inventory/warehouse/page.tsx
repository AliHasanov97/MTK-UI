import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { PageHeader } from "../../shared/ui/PageHeader";
import { AnbarView } from "./AnbarView";

export default async function AnbarPage() {
  const t = await getTranslations("panel.inventory");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader title={t("pages.warehouse.title")} actions={<span className="ledger-badge">{t("pages.warehouse.badge")}</span>}>
          {t("pages.warehouse.lead")}
        </PageHeader>
        <AnbarView />
      </div>
    </RequireRole>
  );
}
