import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../../components/auth/RequireRole";
import { ROLES } from "../../../../lib/auth/roleConstants";
import { PageHeader } from "../../../shared/ui/PageHeader";
import { SalinmaDetailView } from "./SalinmaDetailView";

export default async function SalinmaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("panel.finance.purchases");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT]}>
      <div className="panel-page">
        <PageHeader
          title={t("detailTitle")}
          back={{ href: "/panel/finance/charges", label: t("backToList") }}
        >
          {t("detailLead")}
        </PageHeader>
        <SalinmaDetailView purchaseId={id} />
      </div>
    </RequireRole>
  );
}
