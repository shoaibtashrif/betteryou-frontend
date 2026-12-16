import type { Metadata, Viewport } from "next";
import "./fonts.css";
import "./globals.css";
import "./figma.css";
import "./command-center.css";
import { AppProvider } from "@/context/AppContext";
import ThemeControl from "@/components/ThemeControl";
import KeyboardViewport from "@/components/KeyboardViewport";
import AppShell from "@/components/AppShell";

export const viewport: Viewport = { width: "device-width", initialScale: 1, interactiveWidget: "resizes-content" };

export const metadata: Metadata = {
  title: "Better You — AI Accountability Coach",
  description:
    "Discipline, quietly. An AI-powered accountability coach combining structure with emotional intelligence. Plan your day, track your habits, and stay locked in.",
  keywords: ["Better You", "AI coach", "accountability", "goal tracking", "life coaching", "productivity"],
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
