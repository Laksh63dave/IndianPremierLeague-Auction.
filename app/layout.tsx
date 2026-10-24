import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#f5f0e8",
};

export const metadata: Metadata = {
  title: {
    default: "AuctionArena • IPL 2026 Mega Auction & Tournament Simulator",
    template: "%s | AuctionArena",
  },
  description: "IPL 2026 cricket auction and season tournament simulator. Manage your ₹120 Crore franchise purse, bid against 9 rival owners, and build your championship Playing XI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f5f0e8] text-black selection:bg-yellow-300 selection:text-black">
        {children}
      </body>
    </html>
  );
}
