import Link from "next/link";
import { RequireRole } from "../../../../components/auth/RequireRole";
import { ROLES } from "../../../../lib/auth/roleConstants";
import { IssueDetailView } from "./IssueDetailView";

export default async function IssueDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <div className="panel-page-head">
          <div>
            <Link className="owner-link" href="/panel/inventar/cixarislar">
              ← Çıxarışlara qayıt
            </Link>
            <h1>Çıxarış sənədi</h1>
            <p className="panel-page-lead">Sənəd, sətirlər və çıxarılan nomenklaturalar.</p>
          </div>
        </div>
        <IssueDetailView issueId={id} />
      </div>
    </RequireRole>
  );
}
