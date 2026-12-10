import { pageMeta } from "@/i18n/server";
import { Onboarding } from "./onboarding";

export const generateMetadata = () => pageMeta("pages.welcome");

export default function Page() {
  return <Onboarding />;
}
