import type { Metadata, Viewport } from "next";
import "./fonts.css";
import "./globals.css";
import "./figma.css";
import "./command-center.css";
import "./v4.css";
import { AppProvider } from "@/context/AppContext";
import ThemeControl from "@/components/ThemeControl";
import KeyboardViewport from "@/components/KeyboardViewport";
import AppShell from "@/components/AppShell";

export const viewport: Viewport = { width: "device-width", initialScale: 1, interactiveWidget: "resizes-content" };

export const metadata: Metadata = {
  metadataBase: new URL("https://betteryoucoach.com"),
  title: "BetterYou — AI Accountability Coach",
  description:
    "Discipline, quietly. An AI-powered accountability coach combining structure with emotional intelligence. Plan your day, track your habits, and stay locked in.",
  keywords: ["BetterYou", "Better You", "AI coach", "accountability", "goal tracking", "life coaching", "productivity"],
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "BetterYou — AI Accountability Coach",
    description:
      "Discipline, quietly. An AI-powered accountability coach combining structure with emotional intelligence.",
    url: "https://betteryoucoach.com",
    siteName: "BetterYou",
    images: [{ url: "/icon-512.png", width: 512, height: 512, alt: "BetterYou" }],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "BetterYou — AI Accountability Coach",
    description:
      "Discipline, quietly. An AI-powered accountability coach combining structure with emotional intelligence.",
    images: ["/icon-512.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <KeyboardViewport />
        <ThemeControl />
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
