"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { searchApartments, type Apartment } from "../../lib/api/buildings";
import { useAccessToken } from "../shared/hooks/useAccessToken";

// Mirrors OwnerPicker.tsx — same portal-to-body positioning (so a modal's own
// max-height/overflow-y:auto can't clip the results panel).
export function ApartmentPicker({
  selected,
  onSelect,
  label,
}: {
  selected: Apartment | null;
  onSelect: (apartment: Apartment | null) => void;
  label?: string;
}) {
  const t = useTranslations("panel.buildings");
  const tu = useTranslations("panel.ui");
  const authToken = useAccessToken();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Apartment[]>([]);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authToken) return;
    const timer = setTimeout(() => {
      const trimmed = query.trim();
      if (!trimmed) {
        setResults([]);
        return;
      }
      searchApartments(authToken, { searchTerm: trimmed, pageSize: 8 })
        .then((res) => setResults(res.items))
        .catch(() => setResults([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [authToken, query]);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        inputRef.current &&
        !inputRef.current.contains(target) &&
        panelRef.current &&
        !panelRef.current.contains(target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function handleFocus() {
    const rect = inputRef.current?.getBoundingClientRect();
    if (rect) {
      setPosition({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    }
    setOpen(true);
  }

  if (selected) {
    return (
      <div className="owner-picker-selected">
        <div>
          <strong>
            {t("pickers.apartmentOption", {
              number: selected.apartmentNumber,
              building: selected.building.name,
            })}
          </strong>
          <span>{selected.currentOwner?.name ?? t("noOwner")}</span>
        </div>
        <button type="button" className="panel-btn panel-btn-sm" onClick={() => onSelect(null)}>
          {t("pickers.change")}
        </button>
      </div>
    );
  }

  return (
    <div className="form-field">
      <label>{label ?? t("apartment")}</label>
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={handleFocus}
        placeholder={t("pickers.apartmentSearchPlaceholder")}
        autoComplete="off"
      />
      {open &&
        position &&
        query.trim() &&
        createPortal(
          <div
            className="owner-picker-results"
            ref={panelRef}
            style={{ top: position.top, left: position.left, width: position.width }}
          >
            {results.length === 0 ? (
              <p className="col-filter-empty">{tu("noMatches")}</p>
            ) : (
              results.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className="owner-picker-result"
                  onClick={() => {
                    onSelect(a);
                    setQuery("");
                    setOpen(false);
                  }}
                >
                  <strong>
                    {t("pickers.apartmentOption", { number: a.apartmentNumber, building: a.building.name })}
                  </strong>
                  <span>{a.currentOwner?.name ?? t("noOwner")}</span>
                </button>
              ))
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
