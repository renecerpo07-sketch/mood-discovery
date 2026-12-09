import type { MetadataRoute } from "next";
import { BRAND } from "@/components/brand/geometry";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MOOD — Find what feels like you",
    short_name: "MOOD",
    description: "Descubre música, películas, series y libros a partir de tus gustos y de cómo te sientes.",
    start_url: "/",
    display: "standalone",
    background_color: BRAND.ivory,
    theme_color: BRAND.ivory,
    lang: "es",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/brand/mood-app-icon.svg", sizes: "512x512", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
