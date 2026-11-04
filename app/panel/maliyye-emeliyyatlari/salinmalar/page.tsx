import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { PageHeader } from "../../shared/ui/PageHeader";
import { SalinmalarView } from "./SalinmalarView";

export default function SalinmalarPage() {
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT]}>
      <div className="panel-page">
        <PageHeader title="Salınmalar" actions={<span className="ledger-badge">Təchizat</span>}>
          Alınan mal və xidmətləri, tədarükçü və qaimə məlumatları ilə birlikdə qeydiyyata alın.
        </PageHeader>
        <SalinmalarView />
      </div>
    </RequireRole>
  );
}
