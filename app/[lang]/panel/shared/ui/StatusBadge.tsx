"use client";

import type { ReactNode } from "react";

/**
 * `vendor-status` nişanı. Status → CSS sinfi məntiqi əvvəl hər cədvəldə
 * `className={`vendor-status ${...}`}` kimi təkrarlanırdı; artıq yeganə
 * mənbə budur (bax: KOMPONENTLESDIRME.md, Mərhələ 1b).
 *
 *   <StatusBadge status={c.isActive ? "active" : "suspended"}>
 *     {c.isActive ? "Aktiv" : "Dayandırılıb"}
 *   </StatusBadge>
 */
export type StatusKind = "active" | "suspended" | "open" | "partial" | "paid" | "cancelled";

const STATUS_CLASS: Record<StatusKind, string> = {
  active: "vendor-status-active",
  suspended: "vendor-status-suspended",
  open: "vendor-status-open",
  partial: "vendor-status-partial",
  paid: "vendor-status-paid",
  cancelled: "vendor-status-cancelled",
};

export function StatusBadge({
  status,
  children,
  className,
}: {
  status: StatusKind;
  children: ReactNode;
  /** Əlavə sinif (məs. `debt-charge-top` içində ölçü düzəlişi). */
  className?: string;
}) {
  return (
    <span className={`vendor-status ${STATUS_CLASS[status]}${className ? ` ${className}` : ""}`}>
      {children}
    </span>
  );
}
