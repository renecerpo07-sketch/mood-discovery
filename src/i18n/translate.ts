import type { Locale } from "./config";
import { LOCALE_TAG } from "./config";

/** A dictionary is a nested object of strings; plural entries are objects with Intl plural categories. */
export type Dict = { [key: string]: string | Dict };
export type Vars = Record<string, string | number | null | undefined>;
export type TFunction = ((key: string, vars?: Vars) => string) & { has: (key: string) => boolean; locale: Locale };

const PLURAL_KEYS = new Set(["zero", "one", "two", "few", "many", "other"]);

function lookup(dict: Dict, key: string): string | Dict | undefined {
  let node: string | Dict | undefined = dict;
  for (const part of key.split(".")) {
    if (!node || typeof node === "string") return undefined;
    node = node[part];
  }
  return node;
}

function interpolate(s: string, vars?: Vars) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (vars[k] === undefined || vars[k] === null ? m : String(vars[k])));
}

/**
 * Builds t(key, vars). Supports {interpolation}, plurals ({ one, other, few, many } chosen with Intl.PluralRules
 * from vars.count), and reports missing keys (returns the key so gaps are visible, never crashes).
 */
export function createT(dict: Dict, locale: Locale): TFunction {
  const rules = new Intl.PluralRules(LOCALE_TAG[locale]);
  const fmt = new Intl.NumberFormat(LOCALE_TAG[locale]);
  const t = ((key: string, vars?: Vars) => {
    const node = lookup(dict, key);
    if (typeof node === "string") return interpolate(node, vars);
    if (node && typeof node === "object" && Object.keys(node).every((k) => PLURAL_KEYS.has(k))) {
      const count = Number(vars?.count ?? 0);
      const form = (node[rules.select(count)] ?? node.other) as string | undefined;
      if (typeof form === "string") return interpolate(form, { ...vars, count: fmt.format(count) });
    }
    if (process.env.NODE_ENV !== "production") console.warn(`[i18n] missing key "${key}" (${locale})`);
    return key;
  }) as TFunction;
  t.has = (key: string) => typeof lookup(dict, key) === "string";
  t.locale = locale;
  return t;
}

/** Deep merge used to fill gaps in a translation with the fallback language. */
export function mergeDict(base: Dict, over: Dict): Dict {
  const out: Dict = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = out[k];
    out[k] = v && typeof v === "object" && b && typeof b === "object" ? mergeDict(b, v) : v;
  }
  return out;
}

export function formatDate(locale: Locale, date: Date | string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat(LOCALE_TAG[locale], opts).format(typeof date === "string" ? new Date(date) : date);
}

export function formatNumber(locale: Locale, n: number, opts?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(LOCALE_TAG[locale], opts).format(n);
}
