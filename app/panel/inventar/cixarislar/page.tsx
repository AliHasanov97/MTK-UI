import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { PageHeader } from "../../shared/ui/PageHeader";
import { CixarislarView } from "./CixarislarView";

export default function CixarislarPage() {
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader title="Çıxarışlar" actions={<span className="ledger-badge">Çıxarış</span>}>
          Çıxarış sənədləri və anbar jurnalı. Sənəd yaradılan kimi stok azalır.
        </PageHeader>
        <CixarislarView />
      </div>
    </RequireRole>
  );
}
