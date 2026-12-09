import { AppShell } from "@/components/navigation/sidebar";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
