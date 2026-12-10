import { pageMeta } from "@/i18n/server";
import { RegisterForm } from "./register-form";

export const generateMetadata = () => pageMeta("common.actions.signUp");

export default function Page() {
  return <RegisterForm />;
}
