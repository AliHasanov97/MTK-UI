import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { RequireRole } from "../../components/auth/RequireRole";
import { ROLES } from "../../lib/auth/roleConstants";

export default async function MaliyyeEmeliyyatlariPage() {
  const t = await getTranslations("panel.finance.home");

  const sections = [
    {
      title: t("incomeExpense"),
      links: [
        { href: "/panel/finance/payments", label: t("payments") },
        { href: "/panel/finance/expenses", label: t("expenses") },
        { href: "/panel/finance/extra-income", label: t("extraIncome") },
      ],
    },
    {
      title: t("supplyTariffs"),
      links: [
        { href: "/panel/finance/tariffs", label: t("tariffs") },
        { href: "/panel/finance/charges", label: t("purchases") },
      ],
    },
    {
      title: t("payroll"),
      links: [
        { href: "/panel/finance/payroll", label: t("payrollPage") },
        { href: "/panel/finance/vacation-pays", label: t("vacationPays") },
      ],
    },
  ];

  return (
    <RequireRole allowed={[ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT]}>
      <div className="panel-page">
        <h1>{t("title")}</h1>
        <p className="panel-page-lead">{t("lead")}</p>

        {sections.map((section) => (
          <div key={section.title} style={{ marginBottom: "2rem" }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "1rem", color: "var(--ink)" }}>
              {section.title}
            </h2>
            <div className="panel-card-grid">
              {section.links.map((link) => (
                <Link className="panel-card" href={link.href} key={link.href}>
                  <h3>{link.label}</h3>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </RequireRole>
  );
}
