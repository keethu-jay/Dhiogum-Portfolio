/** Site-wide fonts, tab title, and the rule that public pages always read fresh data. */
import type { Metadata } from "next";
import localFont from "next/font/local";
import { siteUrl } from "@/backend/site-url";
import "./globals.css";

const spaceGrotesk = localFont({
  src: "../frontend/components/fonts/web/SpaceGrotesk-Medium.woff2",
  weight: "500",
  style: "normal",
  display: "swap",
  variable: "--font-space-grotesk",
});

const clashDisplay = localFont({
  src: [
    {
      path: "../frontend/components/fonts/web/ClashDisplay-Semibold.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../frontend/components/fonts/web/ClashDisplay-Bold.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  display: "swap",
  variable: "--font-clash-display",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Dhiogo Machado",
    template: "%s · Dhiogo Machado",
  },
  description: "Paintings, drawings, and prints by Dhiogo Machado.",
  openGraph: {
    type: "website",
    siteName: "Dhiogo Machado",
    description: "Paintings, drawings, and prints by Dhiogo Machado.",
    images: [{ url: "/about-portrait.jpg" }],
  },
};

/** Public pages always read the latest saved words and pictures. */
export const dynamic = "force-dynamic";

/** Wraps every screen with the site fonts and the default browser-tab title. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${clashDisplay.variable} h-full antialiased`}
      style={{ fontSize: "112.5%" }}
    >
      {/* Grammarly adds attributes to body before React loads. This ignores that mismatch. */}
      <body className="min-h-full flex flex-col font-sans" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
