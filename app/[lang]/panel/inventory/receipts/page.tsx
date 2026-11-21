import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { PageHeader } from "../../shared/ui/PageHeader";
import { MovementView } from "../MovementView";

export default async function DaxilolmalarPage() {
  const t = await getTranslations("panel.inventory");
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader title={t("pages.receipts.title")} actions={<span className="ledger-badge">{t("pages.receipts.badge")}</span>}>
          {t("pages.receipts.lead")}
        </PageHeader>
        <MovementView transactionType="Receipt" />
      </div>
    </RequireRole>
  );
}
