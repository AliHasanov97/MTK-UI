"use client";

import { useEffect, useState } from "react";

/**
 * Dəyərin gecikmədən (default 350 ms) sonrakı son vəziyyəti — axtarış
 * qutularında hər klavişə sorğu getməsin deyə.
 *
 * Əvvəl hər view öz `useEffect` + `setTimeout` blokunu yazırdı (14 surət);
 * indi:
 *
 *   const searchTerm = useDebouncedValue(searchInput.trim(), 350);
 */
export function useDebouncedValue<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
