import type { Metadata, Viewport } from "next";
import { Inter, Manrope, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LibraryProvider } from "@/components/providers/library-provider";
import { CustomCursor } from "@/components/motion/custom-cursor";
import { QuickViewProvider } from "@/components/cards/quick-view";
import { CommandSearchProvider } from "@/components/search/command-search";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "MOOD — Discover what moves you", template: "%s · MOOD" },
  description: "Descubre música, películas, series y libros a partir de tus gustos y de cómo te sientes.",
  openGraph: {
    title: "MOOD — Discover what moves you",
    description: "Music, stories, movies and books that connect with your mood.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#101014", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${manrope.variable} ${inter.variable} ${jakarta.variable} dark h-full antialiased`}>
      <body className="min-h-full bg-canvas text-fg">
        <TooltipProvider>
          <LibraryProvider>
            <QuickViewProvider>
              <CommandSearchProvider>{children}</CommandSearchProvider>
            </QuickViewProvider>
          </LibraryProvider>
        </TooltipProvider>
        <Toaster position="bottom-center" />
        <CustomCursor />
      </body>
    </html>
  );
}
