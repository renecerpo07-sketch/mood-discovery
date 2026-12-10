import { LegalPage } from "@/components/legal/legal-page";
import { pageMeta } from "@/i18n/server";

export const generateMetadata = () => pageMeta("legal.privacy.title", "legal.privacy.description");

export default function PrivacyPage() {
  return <LegalPage doc="privacy" />;
}
