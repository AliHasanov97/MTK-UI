import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";
import { PageHeader } from "../shared/ui/PageHeader";
import { MusterilerView } from "./MusterilerView";

export default function MusterilerPage() {
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT]}>
      <div className="panel-page">
        <PageHeader title="Müştərilər" actions={<span className="ledger-badge">Gəlir</span>}>
          Bizə ödəniş edən kənar tərəflər. Tədarükçülərdən fərqli olaraq, müştərilər bizə borclu olur.
        </PageHeader>
        <MusterilerView />
      </div>
    </RequireRole>
  );
}
