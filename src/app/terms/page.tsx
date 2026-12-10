import { LegalPage } from "@/components/legal/legal-page";
import { pageMeta } from "@/i18n/server";

export const generateMetadata = () => pageMeta("legal.terms.title", "legal.terms.description");

export default function TermsPage() {
  return <LegalPage doc="terms" />;
}
