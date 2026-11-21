#!/usr/bin/env node
/**
 * Lüğət yoxlaması: `messages/az.json` (mənbə) ilə `messages/ru.json` eyni
 * açarlara malik olmalıdır, boş mətn olmamalıdır və `{param}` yerləşdiriciləri
 * uyğun olmalıdır.
 *
 * İstifadə: npm run i18n:check
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MESSAGES_DIR = join(process.cwd(), "messages");
const SOURCE = "az";

function readMessages(locale) {
  return JSON.parse(readFileSync(join(MESSAGES_DIR, `${locale}.json`), "utf8"));
}

function flatten(obj, prefix = "", out = new Map()) {
  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      const path = `${prefix}.${index}`;
      if (item && typeof item === "object") flatten(item, path, out);
      else out.set(path, item);
    });
    return out;
  }
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      flatten(value, path, out);
    } else if (Array.isArray(value)) {
      flatten(value, path, out);
    } else {
      out.set(path, value);
    }
  }
  return out;
}

/**
 * ICU mesajındakı parametrlər: `{name}` və `{count, plural, ...}` hər ikisi.
 * Sadə `/\{(\w+)\}/` plural parametrlərini tutmurdu — bu versiya `,` və `}`
 * ilə bitən adları da sayır, daxili `#` və alt-braces-ları nəzərə almır.
 */
function placeholders(text) {
  if (typeof text !== "string") return [];
  return [...text.matchAll(/\{\s*([a-zA-Z0-9_]+)\s*[,}]/g)].map((m) => m[1]).sort();
}

const locales = readdirSync(MESSAGES_DIR)
  .filter((file) => file.endsWith(".json"))
  .map((file) => file.replace(/\.json$/, ""));

if (!locales.includes(SOURCE)) {
  console.error(`✗ messages/${SOURCE}.json tapılmadı.`);
  process.exit(1);
}

const source = flatten(readMessages(SOURCE));
const problems = [];

for (const locale of locales) {
  if (locale === SOURCE) continue;
  const target = flatten(readMessages(locale));

  for (const [key, value] of source) {
    if (!target.has(key)) {
      problems.push(`${locale}.json: çatışmır → ${key}`);
      continue;
    }
    const translated = target.get(key);
    if (typeof translated !== "string" || translated.trim() === "") {
      problems.push(`${locale}.json: boş mətn → ${key}`);
      continue;
    }
    const expected = placeholders(value);
    const actual = placeholders(translated);
    if (expected.join(",") !== actual.join(",")) {
      problems.push(
        `${locale}.json: parametr uyğunsuzluğu → ${key} (gözlənilir: {${expected.join("} {")}}, tapıldı: {${actual.join("} {")}})`,
      );
    }
  }

  for (const key of target.keys()) {
    if (!source.has(key)) problems.push(`${locale}.json: artıq açar → ${key}`);
  }
}

if (problems.length > 0) {
  console.error(`✗ Lüğət yoxlaması uğursuz oldu (${problems.length} problem):`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(`✓ Lüğətlər uyğundur: ${[...source.keys()].length} açar × ${locales.length} dil.`);
