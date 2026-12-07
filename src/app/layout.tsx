import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import { PressProvider } from "@/context/PressContext";

// Print-design typefaces, exposed as CSS variables for the design canvas only
const designSans = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});
const designSerif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ORBIX PRESS — Management System",
  description:
    "Design visiting cards, brochures, 2027 calendars and banners online, proof them to the millimetre and track every job from press to doorstep. English, Bahasa Melayu and 中文.",
  appleWebApp: {
    capable: true,
    title: "ORBIX PRESS",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

/**
 * Applies the saved appearance (System / Light / Dark) before first paint,
 * so dark-mode users never see a white flash.
 */
const appearanceScript = `(function(){try{var t=localStorage.getItem('cetakpro-theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${designSans.variable} ${designSerif.variable}`}
    >
      <head>
        <script nonce={nonce}>{appearanceScript}</script>
      </head>
      <body className="min-h-screen flex flex-col bg-canvas text-slate-900 antialiased">
        <PressProvider>{children}</PressProvider>
      </body>
    </html>
  );
}
