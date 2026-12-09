/**
 * MOOD brand geometry — "Intersección".
 * Two rings of equal size overlap: what you feel ∩ what you discover. The lens where they meet
 * is the only filled shape and always carries the accent (Mocha). Pure math, no assets, so the
 * same mark renders in React, in static SVG files and inside OG/app-icon images.
 */

export const BRAND = {
  ivory: "#F5F1EA",
  sand: "#DED5C8",
  taupe: "#A69A88",
  mocha: "#62594E",
  charcoal: "#292824",
  paper: "#FBF9F5",
} as const;

export interface RingsGeometry {
  width: number;
  height: number;
  r: number;
  stroke: number;
  cx1: number;
  cx2: number;
  cy: number;
  lens: string;
}

/** Two rings of radius r (stroke centered) whose centers are `gap` apart. */
export function rings(r: number, stroke: number, gap: number, pad = 0): RingsGeometry {
  const outer = r + stroke / 2;
  const cx1 = pad + outer;
  const cx2 = cx1 + gap;
  const cy = pad + outer;
  const width = cx2 + outer + pad;
  const height = cy + outer + pad;
  // Lens = intersection of the two ring centerline circles.
  const half = gap / 2;
  const h = Math.sqrt(Math.max(r * r - half * half, 0));
  const mx = cx1 + half;
  const f = (n: number) => Number(n.toFixed(2));
  const lens = `M${f(mx)} ${f(cy - h)}A${r} ${r} 0 0 1 ${f(mx)} ${f(cy + h)}A${r} ${r} 0 0 1 ${f(mx)} ${f(cy - h)}Z`;
  return { width: f(width), height: f(height), r, stroke, cx1: f(cx1), cx2: f(cx2), cy: f(cy), lens };
}

/** The symbol (app icon, favicon, avatar). */
export const MARK = rings(15, 6, 16, 1);
/** The double "O" inside the wordmark: stroke matches Manrope ExtraBold at cap height. */
export const WORD_OO = rings(12.5, 5, 14.5);

/** Standalone SVG markup of the mark, e.g. for /public/brand files and favicons. */
export function markSvg({ fg = BRAND.charcoal, accent = BRAND.mocha, bg, radius = 0.24, size = 64 }: { fg?: string; accent?: string; bg?: string; radius?: number; size?: number } = {}) {
  const g = MARK;
  const scale = (size * 0.78) / g.width;
  const tx = (size - g.width * scale) / 2;
  const ty = (size - g.height * scale) / 2;
  const rect = bg ? `<rect width="${size}" height="${size}" rx="${size * radius}" fill="${bg}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${rect}<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})"><path d="${g.lens}" fill="${accent}"/><circle cx="${g.cx1}" cy="${g.cy}" r="${g.r}" fill="none" stroke="${fg}" stroke-width="${g.stroke}"/><circle cx="${g.cx2}" cy="${g.cy}" r="${g.r}" fill="none" stroke="${fg}" stroke-width="${g.stroke}"/></g></svg>`;
}
