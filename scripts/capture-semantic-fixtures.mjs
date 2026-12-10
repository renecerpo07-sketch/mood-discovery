#!/usr/bin/env node
/**
 * Captures REAL metadata for the semantic-engine test fixtures (nothing is typed by hand):
 *  - items come from MOOD's own public API (Deezer, Wikidata, TVmaze, Open Library…),
 *  - verified tags come from Wikidata SPARQL (artist genres by Deezer id; film genres,
 *    main subjects and movements).
 * Usage: node scripts/capture-semantic-fixtures.mjs [baseUrl]  → tests/fixtures/semantic-works.json
 */
import { writeFileSync, mkdirSync } from "node:fs";

const BASE = process.argv[2] ?? "https://mood-discovery.vercel.app";
const UA = "MOOD-discovery/1.0 (https://github.com/renecerpo07-sketch/mood-discovery)";

const WORKS = {
  music: [
    ["lana", "Video Games Lana Del Rey"],
    ["cocteau", "Heaven or Las Vegas Cocteau Twins"],
    ["mazzy", "Fade Into You Mazzy Star"],
    ["portishead", "Glory Box Portishead"],
    ["beachhouse", "Space Song Beach House"],
    ["nickdrake", "Pink Moon Nick Drake"],
    ["daftpunk", "One More Time Daft Punk"],
    ["badbunny", "Titi Me Pregunto Bad Bunny"],
  ],
  movies: [
    ["mulholland", "Mulholland Drive"],
    ["persona", "Persona Bergman"],
    ["blackswan", "Black Swan"],
    ["eternal", "Eternal Sunshine of the Spotless Mind"],
    ["lostintranslation", "Lost in Translation"],
    ["hangover", "The Hangover"],
    ["lostHighway", "Lost Highway"],
  ],
  series: [
    ["twinpeaks", "Twin Peaks"],
    ["dark", "Dark"],
    ["truedetective", "True Detective"],
    ["severance", "Severance"],
    ["friends", "Friends"],
    ["brooklyn", "Brooklyn Nine-Nine"],
  ],
  books: [
    ["norwegianwood", "Norwegian Wood Murakami"],
    ["belljar", "The Bell Jar Sylvia Plath"],
    ["catcher", "The Catcher in the Rye"],
    ["stranger", "The Stranger Camus"],
    ["bridget", "Bridget Jones's Diary"],
    ["hobbit", "The Hobbit"],
  ],
};

const getJson = async (url, init = {}) => {
  const r = await fetch(url, { ...init, headers: { "User-Agent": UA, "Accept-Language": "es", ...(init.headers ?? {}) } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
};
const sparql = async (q) =>
  (await getJson(`https://query.wikidata.org/sparql?query=${encodeURIComponent(q)}`, { headers: { Accept: "application/sparql-results+json" } })).results.bindings;

const out = {};
for (const [category, list] of Object.entries(WORKS)) {
  for (const [key, q] of list) {
    const s = await getJson(`${BASE}/api/search?category=${category}&q=${encodeURIComponent(q)}`);
    const first = (s.items ?? s.data?.items ?? [])[0];
    if (!first) {
      console.warn("no result", key);
      continue;
    }
    const d = await getJson(`${BASE}/api/item?ref=${encodeURIComponent(first.ref)}`);
    const item = d.item ?? d.data?.item ?? d;
    let tags = [];
    if (item.provider === "deezer") {
      const id = item.kind === "artist" ? item.providerId : item.meta?.artistId;
      const rows = await sparql(`SELECT ?gLabel WHERE { ?a wdt:P2722 "${id}"; wdt:P136 ?g . SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". } }`);
      tags = rows.map((r) => r.gLabel.value);
    } else if (item.provider === "wikidata") {
      const rows = await sparql(`SELECT ?xLabel WHERE { wd:${item.providerId} wdt:P136|wdt:P921|wdt:P135 ?x . SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". } }`);
      tags = rows.map((r) => r.xLabel.value).filter((x) => !/^Q\d+$/.test(x));
    }
    out[key] = {
      item: {
        ref: item.ref, provider: item.provider, kind: item.kind, category: item.category, providerId: item.providerId,
        title: item.title, subtitle: item.subtitle ?? null, year: item.year ?? null, genres: item.genres ?? [], keywords: item.keywords ?? [],
        creators: item.creators ?? [], description: item.description ?? null, meta: item.meta ?? {},
      },
      tags,
    };
    console.log(key.padEnd(18), item.title, "—", (item.creators ?? []).join(", "), "| tags:", tags.length);
  }
}
mkdirSync("tests/fixtures", { recursive: true });
writeFileSync("tests/fixtures/semantic-works.json", JSON.stringify({ capturedAt: new Date().toISOString(), source: BASE, works: out }, null, 1) + "\n");
console.log("saved", Object.keys(out).length, "works");
