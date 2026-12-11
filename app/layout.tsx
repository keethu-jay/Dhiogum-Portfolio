import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const spaceGrotesk = localFont({
  src: "../frontend/components/fonts/web/SpaceGrotesk-Medium.woff2",
  weight: "500",
  style: "normal",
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
  variable: "--font-clash-display",
});

export const metadata: Metadata = {
  title: {
    default: "Dhiogo Machado",
    template: "%s · Dhiogo Machado",
  },
  description: "Paintings, drawings, and prints by Dhiogo Machado.",
};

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
