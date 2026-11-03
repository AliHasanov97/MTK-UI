import { RequireRole } from "../../../components/auth/RequireRole";
import { ROLES } from "../../../lib/auth/roleConstants";
import { CixarislarView } from "./CixarislarView";

export default function CixarislarPage() {
  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <div className="panel-page-head">
          <div>
            <h1>Çıxarışlar</h1>
            <p className="panel-page-lead">
              Çıxarış sənədləri və anbar jurnalı. Sənəd yaradılan kimi stok azalır.
            </p>
          </div>
          <span className="ledger-badge">Çıxarış</span>
        </div>
        <CixarislarView />
      </div>
    </RequireRole>
  );
}
