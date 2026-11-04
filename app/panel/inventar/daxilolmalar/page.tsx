import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { PageHeader } from "../../shared/ui/PageHeader";
import { MovementView } from "../MovementView";

export default function DaxilolmalarPage() {
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader title="Daxilolmalar" actions={<span className="ledger-badge">Daxilolma</span>}>
          Anbara daxil olan mallar. Məhsullar Payments bölməsindəki alışlarda alınır və orada qəbul
          edilir — bu səhifə yalnız həmin qəbulların tarixçəsini göstərir.
        </PageHeader>
        <MovementView transactionType="Receipt" />
      </div>
    </RequireRole>
  );
}
