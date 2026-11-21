import { getTranslations } from "next-intl/server";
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
  const t = await getTranslations("panel.inventory");

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER]}>
      <div className="panel-page">
        <PageHeader
          title={t("pages.issueDetail.title")}
          back={{ href: "/panel/inventory/issues", label: t("pages.issueDetail.back") }}
        >
          {t("pages.issueDetail.lead")}
        </PageHeader>
        <IssueDetailView issueId={id} />
      </div>
    </RequireRole>
  );
}
