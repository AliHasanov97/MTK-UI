import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../../components/auth/RequireRole";
import { ROLES } from "../../../../lib/auth/roleConstants";
import { GarageDetailView } from "./GarageDetailView";

export default async function GarageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("panel.buildings.pages.garageDetail");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.OWNER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <GarageDetailView garageId={id} />
      </div>
    </RequireRole>
  );
}
