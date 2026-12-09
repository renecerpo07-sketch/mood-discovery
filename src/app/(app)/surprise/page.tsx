import type { Metadata } from "next";
import { SurpriseRoulette } from "./roulette";

export const metadata: Metadata = { title: "Surprise Me", description: "Una ruleta de descubrimientos que respeta tus gustos." };

export default function SurprisePage() {
  return <SurpriseRoulette />;
}
