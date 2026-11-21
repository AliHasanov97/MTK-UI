"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { BBCode } from "./BBCode";
import "./bbcode.css";

type Action = {
  /** `editor.*` açarı (title/label/insert bu prefiksdən qurulur). */
  key: string;
  open: string;
  close: string;
  style?: React.CSSProperties;
  block?: boolean;
  /** Düymədə görünən işarə — dildən asılı deyil. */
  glyph?: string;
};

const ACTIONS: Action[] = [
  { key: "bold", open: "[b]", close: "[/b]", style: { fontWeight: 800 }, glyph: "B" },
  { key: "italic", open: "[i]", close: "[/i]", style: { fontStyle: "italic" }, glyph: "I" },
  { key: "underline", open: "[u]", close: "[/u]", style: { textDecoration: "underline" }, glyph: "U" },
  { key: "strike", open: "[s]", close: "[/s]", style: { textDecoration: "line-through" }, glyph: "S" },
  { key: "h2", open: "[h2]", close: "[/h2]", block: true, glyph: "H2" },
  { key: "h3", open: "[h3]", close: "[/h3]", block: true, glyph: "H3" },
  { key: "bulletList", open: "[list]\n[*] ", close: "\n[*] \n[/list]", block: true },
  { key: "numberedList", open: "[list=1]\n[*] ", close: "\n[*] \n[/list]", block: true },
  { key: "quote", open: "[quote]", close: "[/quote]", block: true },
  { key: "link", open: "[url=https://]", close: "[/url]" },
  { key: "image", open: "[img]", close: "[/img]" },
  { key: "hr", open: "[hr]", close: "", block: true, glyph: "—" },
];

/**
 * BBCode redaktoru: alətlər zolağı + "Yaz / Önizləmə". Mətn BBCode kimi saxlanılır
 * (backend-də sadə mətn sahəsidir), render isə <BBCode> ilə təhlükəsiz edilir.
 */
export function BBCodeEditor({
  id,
  value,
  onChange,
  rows = 12,
  required,
}: {
  id?: string;
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  required?: boolean;
}) {
  const t = useTranslations("editor");
  const ref = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");

  function apply(a: Action) {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const selected = value.slice(start, end);
    const inner = selected || (t.has(`insert.${a.key}`) ? t(`insert.${a.key}`) : "");
    const before = a.block && start > 0 && value[start - 1] !== "\n" ? "\n" : "";
    const insert = `${before}${a.open}${inner}${a.close}`;
    onChange(value.slice(0, start) + insert + value.slice(end));

    // Seçim: yazılmış/yer tutucu mətn seçili qalsın ki, dərhal üzərinə yazmaq olsun.
    const innerStart = start + before.length + a.open.length;
    requestAnimationFrame(() => {
      el.focus();
      if (a.close || inner) el.setSelectionRange(innerStart, innerStart + inner.length);
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (!(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    const action = key === "b" ? ACTIONS[0] : key === "i" ? ACTIONS[1] : key === "u" ? ACTIONS[2] : null;
    if (action) {
      e.preventDefault();
      apply(action);
    }
  }

  return (
    <div className="bbe">
      <div className="bbe-bar">
        <div className="bbe-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "write"} className={tab === "write" ? "active" : ""} onClick={() => setTab("write")}>
            {t("write")}
          </button>
          <button type="button" role="tab" aria-selected={tab === "preview"} className={tab === "preview" ? "active" : ""} onClick={() => setTab("preview")}>
            {t("preview")}
          </button>
        </div>
        {tab === "write" && (
          <div className="bbe-tools">
            {ACTIONS.map((a) => (
              <button
                key={a.key}
                type="button"
                title={t(`tools.${a.key}`)}
                style={a.style}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => apply(a)}
              >
                {a.glyph ?? t(`labels.${a.key}`)}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === "write" ? (
        <textarea
          id={id}
          ref={ref}
          className="bbe-text"
          rows={rows}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t("placeholder")}
        />
      ) : (
        <div className="bbe-preview">
          {value.trim() ? <BBCode source={value} /> : <p className="bbe-empty">{t("emptyPreview")}</p>}
        </div>
      )}
    </div>
  );
}
