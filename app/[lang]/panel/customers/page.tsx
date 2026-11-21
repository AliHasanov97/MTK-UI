import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { PageHeader } from "../shared/ui/PageHeader";
import { MusterilerView } from "./MusterilerView";

export default async function MusterilerPage() {
  const t = await getTranslations("panel.customers");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT]}>
      <div className="panel-page">
        <PageHeader title={t("title")} actions={<span className="ledger-badge">{t("badge")}</span>}>
          {t("lead")}
        </PageHeader>
        <MusterilerView />
      </div>
    </RequireRole>
  );
}
