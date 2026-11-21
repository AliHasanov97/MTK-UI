"use client";

import type { ReactNode } from "react";

/**
 * Cədvəl sətirindəki əməliyyat düymələri. 12 faylda eyni `data-table-actions`
 * div təkrarlanırdı (bax: KOMPONENTLESDIRME.md, Mərhələ 1b).
 *
 *   <TableActions>
 *     <button ...>Redaktə</button>
 *   </TableActions>
 */
export function TableActions({ children }: { children: ReactNode }) {
  return <div className="data-table-actions">{children}</div>;
}
