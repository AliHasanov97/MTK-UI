import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { PageHeader } from "../../shared/ui/PageHeader";
import { AnbarView } from "./AnbarView";

export default function AnbarPage() {
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader title="Anbar" actions={<span className="ledger-badge">Anbar</span>}>
          Materialların real vaxt qalıqları. Daxilolma qalığı artırır, çıxarış azaldır.
        </PageHeader>
        <AnbarView />
      </div>
    </RequireRole>
  );
}
