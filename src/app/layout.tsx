import type { Metadata, Viewport } from "next";
import { Inter, Manrope, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LibraryProvider } from "@/components/providers/library-provider";
import { CustomCursor } from "@/components/motion/custom-cursor";
import { QuickViewProvider } from "@/components/cards/quick-view";
import { CommandSearchProvider } from "@/components/search/command-search";
import { headers } from "next/headers";
import { I18nProvider } from "@/i18n/client";
import { getLocale, getT } from "@/i18n/server";
import { getDict } from "@/i18n/dictionaries";
import { LOCALE_TAG } from "@/i18n/config";
import { MoodThemeProvider, PreferencesSync, SectionAccent } from "@/components/providers/preferences";
import "./globals.css";

// Latin + Cyrillic glyphs; Chinese and Japanese fall back to native CJK system fonts (see globals.css).
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin", "cyrillic"], display: "swap" });
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "cyrillic"], display: "swap" });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin", "cyrillic-ext"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    title: { default: "MOOD — Discover what moves you", template: "%s · MOOD" },
    description: t("meta.description"),
    openGraph: { title: "MOOD — Discover what moves you", description: t("meta.og"), type: "website" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#111113" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const section = (await headers()).get("x-mood-section") ?? "home";
  return (
    <html lang={LOCALE_TAG[locale]} data-section={section} suppressHydrationWarning className={`${manrope.variable} ${inter.variable} ${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full bg-canvas text-fg">
        <I18nProvider locale={locale} dict={getDict(locale)}>
          <MoodThemeProvider>
            <TooltipProvider>
              <LibraryProvider>
                <PreferencesSync />
                <SectionAccent />
                <QuickViewProvider>
                  <CommandSearchProvider>{children}</CommandSearchProvider>
                </QuickViewProvider>
              </LibraryProvider>
            </TooltipProvider>
            <Toaster position="bottom-center" />
            <CustomCursor />
          </MoodThemeProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
