"use client";

import { useTranslations } from "next-intl";
import type { UnitKey } from "../../lib/api/inventory";

/**
 * `panel.units.*` açarları. Ölçü vahidinin adı dildən asılıdır, kodu (UnitKey)
 * isə backend ilə müqavilədir — dəyişməz.
 */
export const UNIT_MESSAGE_KEYS: Record<UnitKey, string> = {
  Piece: "piece",
  Meter: "meter",
  Kilogram: "kilogram",
  Liter: "liter",
  Set: "set",
  SquareMeter: "squareMeter",
  CubicMeter: "cubicMeter",
  Box: "box",
  Package: "package",
  Sack: "sack",
};

/** Cari dildə ölçü vahidinin adını qaytaran funksiya. */
export function useUnitLabel() {
  const t = useTranslations("panel.units");
  return (unit: UnitKey) => t(UNIT_MESSAGE_KEYS[unit]);
}
