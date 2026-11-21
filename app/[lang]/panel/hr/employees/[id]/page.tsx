import { getTranslations } from "next-intl/server";
import { RequireRole } from "../../../../components/auth/RequireRole";
import { ROLES } from "../../../../lib/auth/roleConstants";
import { PageHeader } from "../../../shared/ui/PageHeader";
import { EmployeeDetailView } from "./EmployeeDetailView";

export default async function EmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTranslations("panel.hr.employees.detail");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader
          title={t("title")}
          back={{ href: "/panel/hr/employees", label: t("back") }}
        >
          {t("lead")}
        </PageHeader>
        <EmployeeDetailView employeeId={id} />
      </div>
    </RequireRole>
  );
}
