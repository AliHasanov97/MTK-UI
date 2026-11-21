#!/usr/bin/env node
/**
 * Lüğət yığımı: `messages/<dil>/*.json` fraqmentlərini bir faylda birləşdirir.
 *
 * Niyə fraqmentlər: paneldə minlərlə açar var və bir nəhəng JSON faylı
 * konflikt mənbəyidir. Hər modul öz faylını saxlayır, nəticə isə həmişə
 * `messages/<dil>.json`-a yazılır (next-intl yalnız onu oxuyur).
 *
 * İstifadə: npm run i18n:build
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MESSAGES_DIR = join(process.cwd(), "messages");

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function deepMerge(target, source, path = []) {
  for (const [key, value] of Object.entries(source)) {
    if (isPlainObject(value) && isPlainObject(target[key])) {
      deepMerge(target[key], value, [...path, key]);
    } else if (isPlainObject(value)) {
      target[key] = deepMerge({}, value, [...path, key]);
    } else {
      target[key] = value;
    }
  }
  return target;
}

const locales = readdirSync(MESSAGES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

if (locales.length === 0) {
  console.error("✗ messages/<dil>/ qovluğu tapılmadı.");
  process.exit(1);
}

for (const locale of locales) {
  const dir = join(MESSAGES_DIR, locale);
  const files = readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    // `base.json` həmişə birinci olsun — qalanlar onun üzərinə yazılır.
    .sort((a, b) => (a === "base.json" ? -1 : b === "base.json" ? 1 : a.localeCompare(b)));

  const merged = {};
  for (const file of files) {
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(join(dir, file), "utf8"));
    } catch (err) {
      console.error(`✗ ${locale}/${file} JSON deyil: ${err.message}`);
      process.exit(1);
    }
    deepMerge(merged, parsed);
  }

  const output = `${JSON.stringify(merged, null, 2)}\n`;
  writeFileSync(join(MESSAGES_DIR, `${locale}.json`), output, "utf8");
  console.log(`✓ messages/${locale}.json — ${files.length} fraqment`);
}
