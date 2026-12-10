import { pageMeta } from "@/i18n/server";
import { DailyMood } from "./daily-mood";

export const generateMetadata = () => pageMeta("nav.daily", "pages.daily.description");

export default function DailyPage() {
  return <DailyMood />;
}
