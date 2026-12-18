import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EcivreS — Porcelain & Ink Service Marketplace",
    short_name: "EcivreS",
    description: "Discover · Connect · Trade — Services. Opportunities. Everything in one place.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F7F4",
    theme_color: "#252B2C",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/brand/ecivres-app-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
      {
        src: "/favicon.svg",
        sizes: "64x64",
        type: "image/svg+xml",
      },
    ],
  };
}
