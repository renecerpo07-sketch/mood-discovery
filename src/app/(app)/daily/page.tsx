import type { Metadata } from "next";
import { DailyMood } from "./daily-mood";

export const metadata: Metadata = { title: "Daily Mood", description: "Una canción, una película, una serie y un libro para hoy." };

export default function DailyPage() {
  return <DailyMood />;
}
