import { pageMeta } from "@/i18n/server";
import { SurpriseRoulette } from "./roulette";

export const generateMetadata = () => pageMeta("nav.surprise", "pages.surprise.description");

export default function SurprisePage() {
  return <SurpriseRoulette />;
}
