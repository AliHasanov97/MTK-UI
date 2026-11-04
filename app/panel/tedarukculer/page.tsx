import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { PageHeader } from "../shared/ui/PageHeader";
import { TedarukculerView } from "./TedarukculerView";

// Tədarükçülər və onların borcları bir səhifədə: iki seqmentli görünüş.
export default function TedarukculerPage() {
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER]}>
      <div className="panel-page">
        <PageHeader title="Tədarükçülər" actions={<span className="ledger-badge">Təchizat</span>}>
          Müqavilə bağladığımız mal və xidmət tədarükçüləri və onların qarşısında borcumuz. Müqavilə
          üzrə xidmət borcları avtomatik yaradılır, mal borcları isə qaimə ilə.
        </PageHeader>
        <TedarukculerView />
      </div>
    </RequireRole>
  );
}
