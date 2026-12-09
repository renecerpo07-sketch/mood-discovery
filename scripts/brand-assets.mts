/**
 * Regenerates the static brand files from src/components/brand/geometry.ts.
 * Run: node scripts/brand-assets.mts   (Node ≥ 22.18 strips TypeScript types natively)
 */
import { writeFileSync } from "node:fs";
import { BRAND, markSvg } from "../src/components/brand/geometry.ts";

const files: Record<string, string> = {
  "src/app/icon.svg": markSvg({ bg: BRAND.ivory, size: 64 }),
  "public/brand/mood-mark.svg": markSvg({ size: 256 }),
  "public/brand/mood-mark-light.svg": markSvg({ fg: BRAND.ivory, accent: BRAND.taupe, size: 256 }),
  "public/brand/mood-app-icon.svg": markSvg({ bg: BRAND.ivory, size: 512 }),
  "public/brand/mood-app-icon-dark.svg": markSvg({ bg: BRAND.charcoal, fg: BRAND.ivory, accent: BRAND.taupe, size: 512 }),
};
for (const [path, svg] of Object.entries(files)) {
  writeFileSync(path, svg + "\n");
  console.log("wrote", path);
}
