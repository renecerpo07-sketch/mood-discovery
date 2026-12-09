import type { Metadata, Viewport } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LibraryProvider } from "@/components/providers/library-provider";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "MOOD — Find what feels like you", template: "%s · MOOD" },
  description: "Descubre música, películas, series y libros a partir de tus gustos y de cómo te sientes.",
  openGraph: {
    title: "MOOD — Find what feels like you",
    description: "Descubrimiento cultural a partir de tus gustos y tu estado de ánimo.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#F5F1EA" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${manrope.variable} ${dmSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-ivory text-charcoal">
        <TooltipProvider>
          <LibraryProvider>{children}</LibraryProvider>
        </TooltipProvider>
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
