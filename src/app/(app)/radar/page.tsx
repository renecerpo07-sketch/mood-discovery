import type { Metadata } from "next";
import { DiscoveryRadar } from "./radar";

export const metadata: Metadata = { title: "Discovery Radar", description: "Tendencias, joyas ocultas, novedades y selecciones editoriales." };

export default function RadarPage() {
  return <DiscoveryRadar />;
}
