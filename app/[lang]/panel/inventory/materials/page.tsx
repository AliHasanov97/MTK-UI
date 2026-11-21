import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { PageHeader } from "../../shared/ui/PageHeader";
import { MateriallarView } from "./MateriallarView";

export default function MateriallarPage() {
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader title="Materiallar" actions={<span className="ledger-badge">Nomenklatura</span>}>
          Anbarda istifadə olunan mal və xidmətlərin nomenklatura reyestri. Hər materialın unikal
          kodu, kateqoriyası və ölçü vahidi var.
        </PageHeader>
        <MateriallarView />
      </div>
    </RequireRole>
  );
}
