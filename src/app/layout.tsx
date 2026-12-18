import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { SiteAnalytics } from "@/components/analytics/SiteAnalytics";
import { CustomCursor } from "@/components/landing/cursor/CustomCursor";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { home } from "@/components/landing/content/home";
import "./globals.css";

// The site uses the VARIABLE DM Sans (@font-face font-weight: 100 1000) and lets
// optical sizing run. Omitting `weight` is what makes next/font ship the
// variable file instead of static instances - the static 500 cut is ~7% wider
// at display sizes, which is enough to throw the whole headline off.
const dmSans = DM_Sans({
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: home.title,
  description: home.description,
  applicationName: "BugButton",
  icons: {
    icon: [{ url: "/apple-icon.ico", type: "image/x-icon", sizes: "64x64" }],
    shortcut: ["/apple-icon.ico"],
    apple: [{ url: "/apple-icon.ico" }],
  },
  openGraph: {
    title: home.title,
    description: home.description,
    locale: "en_US",
    type: "website",
    images: [{ url: "/og.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: home.title,
    description: home.description,
    images: ["/og.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${dmSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-white font-sans text-black">
        <SmoothScroll>{children}</SmoothScroll>
        <CustomCursor />
        <SiteAnalytics />
      </body>
    </html>
  );
}
