import { ImageResponse } from "next/og";
import { BRAND, markSvg } from "@/components/brand/geometry";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** iOS home-screen icon: the MOOD mark on Ivory (iOS adds its own rounded mask). */
export default function AppleIcon() {
  const svg = markSvg({ size: 180 });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: BRAND.canvas }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain <img> */}
        <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} width={150} height={150} alt="" />
      </div>
    ),
    size,
  );
}
