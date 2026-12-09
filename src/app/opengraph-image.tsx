import { ImageResponse } from "next/og";
import { BRAND, WORD_OO, markSvg } from "@/components/brand/geometry";
import { loadGoogleFont } from "./brand-font";

export const alt = "MOOD — Find what feels like you. Música, películas, series y libros.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

function ooSvg() {
  const g = WORD_OO;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.width} ${g.height}"><path d="${g.lens}" fill="${BRAND.mocha}"/><circle cx="${g.cx1}" cy="${g.cy}" r="${g.r}" fill="none" stroke="${BRAND.charcoal}" stroke-width="${g.stroke}"/><circle cx="${g.cx2}" cy="${g.cy}" r="${g.r}" fill="none" stroke="${BRAND.charcoal}" stroke-width="${g.stroke}"/></svg>`;
}

/** Social preview: the wordmark, the line and the four worlds, in the MOOD palette. */
export default async function OpengraphImage() {
  const headline = "MDFind what feels like you.";
  const small = "MÚSICA · PELÍCULAS · SERIES · LIBROS Descubrimiento cultural por gusto y estado de ánimo";
  const [extraBold, medium] = await Promise.all([loadGoogleFont("Manrope", 800, headline), loadGoogleFont("Manrope", 500, small)]);
  const fonts = [
    ...(extraBold ? [{ name: "Manrope", data: extraBold, weight: 800 as const, style: "normal" as const }] : []),
    ...(medium ? [{ name: "Manrope", data: medium, weight: 500 as const, style: "normal" as const }] : []),
  ];
  const capH = 132;
  const ooW = (WORD_OO.width / WORD_OO.height) * capH;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BRAND.ivory, fontFamily: "Manrope", color: BRAND.charcoal, position: "relative" }}>
        {/* oversized mark bleeding off the right edge, in Sand */}
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img> */}
        <img src={dataUri(markSvg({ fg: BRAND.sand, accent: BRAND.sand, size: 900 }))} width={900} height={900} alt="" style={{ position: "absolute", right: -330, top: -135 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 84px", width: "100%" }}>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 6, color: BRAND.mocha, fontWeight: 500 }}>MÚSICA · PELÍCULAS · SERIES · LIBROS</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", fontSize: 182, fontWeight: 800, letterSpacing: -7, lineHeight: 1 }}>
              <span>M</span>
              {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img> */}
              <img src={dataUri(ooSvg())} width={ooW} height={capH} alt="" style={{ margin: "0 8px" }} />
              <span>D</span>
            </div>
            <div style={{ display: "flex", marginTop: 28, fontSize: 54, fontWeight: 800, letterSpacing: -2 }}>Find what feels like you.</div>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: BRAND.mocha, fontWeight: 500 }}>Descubrimiento cultural por gusto y estado de ánimo</div>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
