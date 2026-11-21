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

/** Rolun cari dildə adı (panel və ictimai səhifələr üçün). */
export function roleLabel(role: Role, locale: string) {
  return (locale === "ru" ? ROLE_LABELS_RU : ROLE_LABELS)[role];
}

export function hasAnyRole(userRoles: string[], allowed: Role[]) {
  return allowed.some((role) => userRoles.includes(role));
}
