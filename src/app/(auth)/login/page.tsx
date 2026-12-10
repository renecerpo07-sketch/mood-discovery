import { Suspense } from "react";
import { LoginForm } from "./login-form";
import { pageMeta } from "@/i18n/server";

export const generateMetadata = () => pageMeta("auth.login.title");

export default function Page() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
