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

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader
          title="Nomenklatura məlumatı"
          back={{ href: "/panel/inventar/materiallar", label: "← Materiallara qayıt" }}
        >
          Materialın məlumatları və əvvəlki alış qiymətləri.
        </PageHeader>
        <NomenclatureDetailView nomenclatureId={id} />
      </div>
    </RequireRole>
  );
}
