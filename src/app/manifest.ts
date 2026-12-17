import type { MetadataRoute } from "next";
import { NOM_APP } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: NOM_APP,
    short_name: NOM_APP,
    description: "Tombola, lots du loto et organisation des événements de l'association.",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#eef1f6",
    theme_color: "#1b2a6b",
    icons: [
      { src: "/icones/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icones/icone-masquable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
