import { pageMeta } from "@/i18n/server";
import { DiscoveryRadar } from "./radar";

export const generateMetadata = () => pageMeta("nav.radar", "pages.radar.description");

export default function RadarPage() {
  return <DiscoveryRadar />;
}
