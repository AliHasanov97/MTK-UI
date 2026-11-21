import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { PageHeader } from "../../shared/ui/PageHeader";
import { SalinmalarView } from "./SalinmalarView";

export default async function SalinmalarPage() {
  const t = await getTranslations("panel.finance.purchases");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT]}>
      <div className="panel-page">
        <PageHeader title={t("title")} actions={<span className="ledger-badge">{t("badge")}</span>}>
          {t("lead")}
        </PageHeader>
        <SalinmalarView />
      </div>
    </RequireRole>
  );
}
