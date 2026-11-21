export const ROLES = {
  ADMIN: "admin",
  ACCOUNTANT: "accountant",
  OWNER: "owner",
  BUILDING_MANAGER: "building-manager",
  EMPLOYEE: "employee",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "İdarəçi",
  accountant: "Mühasib",
  owner: "Mənzil sahibi",
  "building-manager": "Komandant",
  employee: "İşçi",
};

const ROLE_LABELS_RU: Record<Role, string> = {
  admin: "Администратор",
  accountant: "Бухгалтер",
  owner: "Владелец квартиры",
  "building-manager": "Комендант",
  employee: "Сотрудник",
};

const ROLE_LABELS_KK: Record<Role, string> = {
  admin: "Әкімші",
  accountant: "Бухгалтер",
  owner: "Пәтер иесі",
  "building-manager": "Комендант",
  employee: "Қызметкер",
};

const ROLE_LABELS_EN: Record<Role, string> = {
  admin: "Administrator",
  accountant: "Accountant",
  owner: "Apartment owner",
  "building-manager": "Building manager",
  employee: "Employee",
};

/** Rolun cari dildə adı (panel və ictimai səhifələr üçün). */
export function roleLabel(role: Role, locale: string) {
  if (locale === "ru") return ROLE_LABELS_RU[role];
  if (locale === "kk") return ROLE_LABELS_KK[role];
  if (locale === "en") return ROLE_LABELS_EN[role];
  return ROLE_LABELS[role];
}

export function hasAnyRole(userRoles: string[], allowed: Role[]) {
  return allowed.some((role) => userRoles.includes(role));
}
