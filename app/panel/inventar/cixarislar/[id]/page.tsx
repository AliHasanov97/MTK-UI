import { RequireRole } from "../../../../components/auth/RequireRole";
import { ROLES } from "../../../../lib/auth/roleConstants";
import { PageHeader } from "../../../shared/ui/PageHeader";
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
        <PageHeader
          title="Çıxarış sənədi"
          back={{ href: "/panel/inventar/cixarislar", label: "← Çıxarışlara qayıt" }}
        >
          Sənəd, sətirlər və çıxarılan nomenklaturalar.
        </PageHeader>
        <IssueDetailView issueId={id} />
      </div>
    </RequireRole>
  );
}
