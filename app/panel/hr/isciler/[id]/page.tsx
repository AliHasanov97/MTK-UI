import { RequireRole } from "../../../../components/auth/RequireRole";
import { ROLES } from "../../../../lib/auth/roleConstants";
import { PageHeader } from "../../../shared/ui/PageHeader";
import { EmployeeDetailView } from "./EmployeeDetailView";

export default async function EmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader
          title="İşçi kartı"
          back={{ href: "/panel/hr/isciler", label: "← İşçilərə qayıt" }}
        >
          Şəxsi məlumatlar, iş qrafiki, əvvəlki iş yerləri və təhsil.
        </PageHeader>
        <EmployeeDetailView employeeId={id} />
      </div>
    </RequireRole>
  );
}
