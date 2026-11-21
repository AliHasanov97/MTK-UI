import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { MuqavileDetailView } from "./MuqavileDetailView";

export default async function MuqavileDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("panel.contracts");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.OWNER]}>
      <div className="panel-page">
        <h1>{t("detailTitle")}</h1>
        <p className="panel-page-lead">{t("detailLead")}</p>
        <MuqavileDetailView contractId={id} />
      </div>
    </RequireRole>
  );
}
