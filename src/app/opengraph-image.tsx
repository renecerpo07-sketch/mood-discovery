import { ImageResponse } from "next/og";
import { BRAND, WORD_OO, markSvg } from "@/components/brand/geometry";
import { loadGoogleFont } from "./brand-font";

export const alt = "MOOD — Discover what moves you. Música, películas, series y libros.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

function ooSvg() {
  const g = WORD_OO;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.width} ${g.height}"><defs><linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BRAND.violet}"/><stop offset="1" stop-color="${BRAND.pink}"/></linearGradient></defs><path d="${g.lens}" fill="url(#l)"/><circle cx="${g.cx1}" cy="${g.cy}" r="${g.r}" fill="none" stroke="${BRAND.fg}" stroke-width="${g.stroke}"/><circle cx="${g.cx2}" cy="${g.cy}" r="${g.r}" fill="none" stroke="${BRAND.fg}" stroke-width="${g.stroke}"/></svg>`;
}

/** Social preview: wordmark, the line and the four worlds over an aurora glow. */
export default async function OpengraphImage() {
  const headline = "MDDiscover what moves you.";
  const small = "MÚSICA · PELÍCULAS · SERIES · LIBROS Music, stories, movies and books that connect with your mood";
  const [extraBold, medium] = await Promise.all([loadGoogleFont("Manrope", 800, headline), loadGoogleFont("Manrope", 500, small)]);
  const fonts = [
    ...(extraBold ? [{ name: "Manrope", data: extraBold, weight: 800 as const, style: "normal" as const }] : []),
    ...(medium ? [{ name: "Manrope", data: medium, weight: 500 as const, style: "normal" as const }] : []),
  ];
  const capH = 132;
  const ooW = (WORD_OO.width / WORD_OO.height) * capH;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BRAND.canvas, fontFamily: "Manrope", color: BRAND.fg, position: "relative" }}>
        <div style={{ position: "absolute", left: 520, top: -260, width: 900, height: 900, borderRadius: 9999, background: "radial-gradient(circle, rgba(167,139,250,0.45), rgba(16,16,20,0) 65%)", display: "flex" }} />
        <div style={{ position: "absolute", left: 760, top: 160, width: 700, height: 700, borderRadius: 9999, background: "radial-gradient(circle, rgba(240,171,252,0.30), rgba(16,16,20,0) 65%)", display: "flex" }} />
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img> */}
        <img src={dataUri(markSvg({ fg: "rgba(248,247,252,0.10)", accent: "rgba(167,139,250,0.35)", accent2: "rgba(240,171,252,0.35)", size: 900 }))} width={900} height={900} alt="" style={{ position: "absolute", right: -330, top: -135 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 84px", width: "100%" }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 6, color: BRAND.lavender, fontWeight: 500 }}>MÚSICA · PELÍCULAS · SERIES · LIBROS</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", fontSize: 182, fontWeight: 800, letterSpacing: -7, lineHeight: 1 }}>
              <span>M</span>
              {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img> */}
              <img src={dataUri(ooSvg())} width={ooW} height={capH} alt="" style={{ margin: "0 8px" }} />
              <span>D</span>
            </div>
            <div style={{ display: "flex", marginTop: 28, fontSize: 54, fontWeight: 800, letterSpacing: -2 }}>Discover what moves you.</div>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: BRAND.soft, fontWeight: 500 }}>Music, stories, movies and books that connect with your mood</div>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
