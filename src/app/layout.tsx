import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/components/providers/AppProvider";
import { Navbar } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { getSiteUrl } from "@/lib/supabase/config";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "TEMURLANG CHESS — Think. Move. Conquer.",
    template: "%s | TEMURLANG CHESS",
  },
  description:
    "International luxury chess platform. Play against Stockfish AI, challenge opponents in real-time multiplayer, master tactics in the Academy, and compete in rated tournaments.",
  keywords: [
    "TemurLang Chess",
    "online chess",
    "play chess",
    "Stockfish AI",
    "chess tournaments",
    "chess academy",
    "Uzbekistan chess",
    "shaxmat",
  ],
  openGraph: {
    title: "TEMURLANG CHESS — Think. Move. Conquer.",
    description:
      "Premium black-and-gold international chess arena with real-time multiplayer, Stockfish AI, tournaments, and academy.",
    url: siteUrl,
    siteName: "TemurLang Chess",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TEMURLANG CHESS — Think. Move. Conquer.",
    description: "International luxury chess platform with Stockfish AI and real-time multiplayer.",
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0B0B0F",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=JetBrains+Mono:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased selection:bg-[#D4AF37]/30 selection:text-[#FFF0B3]">
        <AppProvider>
          <Navbar />
          <main className="flex-1 pb-20 lg:pb-8">{children}</main>
          <Footer />
          <MobileBottomNav />
        </AppProvider>
      </body>
    </html>
  );
}
