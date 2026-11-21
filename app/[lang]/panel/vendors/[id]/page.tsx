import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { VendorDetailView } from "./VendorDetailView";

export default async function VendorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("panel.vendors");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER]}>
      <div className="panel-page">
        <h1>{t("detail.title")}</h1>
        <p className="panel-page-lead">{t("detail.lead")}</p>
        <VendorDetailView vendorId={id} />
      </div>
    </RequireRole>
  );
}
