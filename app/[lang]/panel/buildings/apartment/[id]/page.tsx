import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../../components/auth/RequireRole";
import { ROLES } from "../../../../lib/auth/roleConstants";
import { ApartmentDetailView } from "./ApartmentDetailView";

export default async function ApartmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("panel.buildings.pages.apartmentDetail");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.OWNER]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>
        <ApartmentDetailView apartmentId={id} />
      </div>
    </RequireRole>
  );
}
