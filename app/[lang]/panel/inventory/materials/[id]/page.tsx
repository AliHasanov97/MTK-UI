import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../../components/auth/RequireRole";
import { ROLES } from "../../../../lib/auth/roleConstants";
import { PageHeader } from "../../../shared/ui/PageHeader";
import { NomenclatureDetailView } from "./NomenclatureDetailView";

export default async function NomenclatureDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("panel.inventory");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader
          title={t("pages.nomenclatureDetail.title")}
          back={{ href: "/panel/inventory/materials", label: t("pages.nomenclatureDetail.back") }}
        >
          {t("pages.nomenclatureDetail.lead")}
        </PageHeader>
        <NomenclatureDetailView nomenclatureId={id} />
      </div>
    </RequireRole>
  );
}
