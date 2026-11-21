import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { PageHeader } from "../shared/ui/PageHeader";
import { TedarukculerView } from "./TedarukculerView";

// Tədarükçülər və onların borcları bir səhifədə: iki seqmentli görünüş.
export default async function TedarukculerPage() {
  const t = await getTranslations("panel.vendors");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER]}>
      <div className="panel-page">
        <PageHeader title={t("title")} actions={<span className="ledger-badge">{t("badge")}</span>}>
          {t("lead")}
        </PageHeader>
        <TedarukculerView />
      </div>
    </RequireRole>
  );
}
