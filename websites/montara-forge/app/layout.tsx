import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { MetaPixel } from "@/components/MetaPixel";
import { AttributionProbe } from "@/components/AttributionProbe";
import { SITE } from "@/lib/site";
import "./globals.css";

/**
 * Self-hosted via next/font (downloaded at build, served from our origin —
 * no runtime request to Google). One variable file covers every weight AND
 * width: headlines use the wide cut (font-stretch 118%), body text normal.
 * globals.css points both --font-display and --font-body at it.
 */
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.montaraforge.com"),
  title: `${SITE.name} — Free On-Site Concrete Estimates in Cedar City & Southern Utah`,
  description:
    "New driveways, driveway replacements, patios, sidewalks and stairs. Licensed & insured in Utah. Financing available. Book a free on-site estimate.",
  // Paid-traffic landing page, not an SEO asset. Applies to every route.
  // Meta Business Manager domain verification for montaraforge.com
  verification: { other: { "facebook-domain-verification": "isiibsjx8v4vamosfm41bvqocdaau3" } },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: "Free On-Site Concrete Estimates — Montara Forge",
    description:
      "New driveways, driveway replacements, patios, sidewalks and stairs in Cedar City & Southern Utah. Licensed & insured. Financing available.",
    url: "/",
  },
  twitter: { card: "summary_large_image" },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-ink text-bone">
        {children}
        <MetaPixel />
        <AttributionProbe />
      </body>
    </html>
  );
}
