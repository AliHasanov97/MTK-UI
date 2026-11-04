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

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT]}>
      <div className="panel-page">
        <PageHeader
          title="Satınalma detalları"
          back={{ href: "/panel/maliyye-emeliyyatlari/salinmalar", label: "← Salınmalara qayıt" }}
        >
          Satınalma, tədarükçü və mal sətirləri üzrə məlumat.
        </PageHeader>
        <SalinmaDetailView purchaseId={id} />
      </div>
    </RequireRole>
  );
}
