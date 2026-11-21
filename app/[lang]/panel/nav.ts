import { ROLES, type Role } from "../lib/auth/roleConstants";

export type SubPage = {
  href: string;
  /** `panel.modules.*` açarı — mətn `messages/<dil>/panel-common.json`-dadır. */
  labelKey: string;
  /** Extra path prefixes that belong to this tab (e.g. its detail pages). */
  matches?: string[];
};

export type NavModule = {
  href: string;
  /** `panel.modules.*` açarı. */
  labelKey: string;
  icon: string;
  roles?: Role[];
  /** When present, this module gets a secondary tab strip for these sub-pages. */
  tabs?: SubPage[];
};

/**
 * The sidebar shows exactly one row per module — never per page. As more
 * modules (HR, Anbar, ...) are added over time, this list only grows by a
 * row each; a module's own sub-pages live in its secondary tab strip
 * instead, so the sidebar never needs scrolling or an accordion.
 */
export const NAV_MODULES: NavModule[] = [
  { href: "/panel", labelKey: "overview", icon: "◎" },
  {
    href: "/panel/buildings/list",
    labelKey: "buildings",
    icon: "⌂",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER],
    tabs: [
      { href: "/panel/buildings/list", labelKey: "buildings", matches: ["/panel/buildings/building"] },
      { href: "/panel/buildings", labelKey: "apartments" },
      { href: "/panel/buildings/garages", labelKey: "garages", matches: ["/panel/buildings/garage"] },
      { href: "/panel/buildings/owners", labelKey: "owners" },
    ],
  },
  {
    href: "/panel/inventory/warehouse",
    labelKey: "inventory",
    icon: "▦",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER],
    tabs: [
      { href: "/panel/inventory/warehouse", labelKey: "warehouse" },
      { href: "/panel/inventory/materials", labelKey: "materials" },
      { href: "/panel/inventory/receipts", labelKey: "receipts" },
      { href: "/panel/inventory/issues", labelKey: "issues" },
    ],
  },
  {
    href: "/panel/finance",
    labelKey: "operations",
    icon: "₼",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT],
    tabs: [
      { href: "/panel/finance", labelKey: "finance" },
      { href: "/panel/debts", labelKey: "debts" },
      { href: "/panel/contracts", labelKey: "contracts" },
      { href: "/panel/vendors", labelKey: "vendors" },
      { href: "/panel/customers", labelKey: "customers" },
    ],
  },
  {
    // Owner gets its own narrow entry into the same pages the staff group above
    // links to — Borclar (every owner's debt) and Maliyyə əməliyyatları (xərc/gəlir
    // entry forms) are deliberately left out, so this can't just widen that
    // group's `roles` instead (tabs have no per-tab role of their own).
    href: "/panel/contracts",
    labelKey: "contracts",
    icon: "₼",
    roles: [ROLES.OWNER],
    tabs: [
      { href: "/panel/contracts", labelKey: "contracts" },
      { href: "/panel/vendors", labelKey: "vendors" },
    ],
  },
  {
    href: "/panel/finance/tariffs",
    labelKey: "tariffs",
    icon: "₼",
    roles: [ROLES.OWNER],
  },
  {
    href: "/panel/transactions",
    labelKey: "transactions",
    icon: "⇄",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER],
  },
  {
    href: "/panel/reports",
    labelKey: "reports",
    icon: "▩",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.ACCOUNTANT, ROLES.OWNER],
    tabs: [
      { href: "/panel/reports", labelKey: "paymentSchedule" },
      { href: "/panel/reports/overview", labelKey: "overviewReport" },
    ],
  },
  {
    href: "/panel/appeals",
    labelKey: "appeals",
    icon: "✳",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER, ROLES.OWNER],
  },
  {
    href: "/panel/hr/employees",
    labelKey: "hr",
    icon: "◈",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER],
    tabs: [
      { href: "/panel/hr/employees", labelKey: "employees" },
      { href: "/panel/hr/requests", labelKey: "requests" },
      { href: "/panel/hr/orders", labelKey: "orders" },
      { href: "/panel/hr/timesheet", labelKey: "timesheet" },
      { href: "/panel/hr/calendar", labelKey: "calendar" },
      { href: "/panel/hr/dictionaries", labelKey: "dictionaries" },
    ],
  },
  {
    href: "/panel/users",
    labelKey: "identification",
    icon: "◐",
    roles: [ROLES.ADMIN],
    tabs: [
      { href: "/panel/users", labelKey: "users" },
      { href: "/panel/roles", labelKey: "roles" },
      { href: "/panel/groups", labelKey: "groups" },
    ],
  },
  {
    // Xəbərlərin idarəsi (CRUD) — admin və komandant. Yayımlananlar ictimai saytda (/news) görünür.
    href: "/panel/news",
    labelKey: "news",
    icon: "✎",
    roles: [ROLES.ADMIN, ROLES.BUILDING_MANAGER],
  },
  {
    href: "/panel/profile",
    labelKey: "profile",
    icon: "☺",
    roles: [ROLES.OWNER],
  },
  {
    href: "/panel/administration",
    labelKey: "administration",
    icon: "⚙",
    roles: [ROLES.ADMIN],
    tabs: [
      { href: "/panel/administration", labelKey: "systemAdmin" },
      { href: "/panel/audit", labelKey: "auditLog" },
    ],
  },
];
