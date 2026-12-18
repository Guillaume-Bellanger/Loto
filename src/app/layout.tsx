import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next } from "next/font/google";
import { SerwistProvider } from "@serwist/turbopack/react";
import { NOM_APP } from "@/lib/config";
import "./globals.css";

// Atkinson Hyperlegible : conçue pour distinguer les caractères proches, utile pour les codes et en plein jour.
const policeTexte = Atkinson_Hyperlegible_Next({
  variable: "--police-texte",
  subsets: ["latin"],
});

const policeCode = Atkinson_Hyperlegible_Mono({
  variable: "--police-code",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: { default: NOM_APP, template: `%s, ${NOM_APP}` },
  description: "Tombola, lots du loto et organisation des événements de l'association.",
  applicationName: NOM_APP,
  appleWebApp: { capable: true, title: NOM_APP, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#1b2a6b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${policeTexte.variable} ${policeCode.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"}>
          {children}
        </SerwistProvider>
      </body>
    </html>
  );
}
