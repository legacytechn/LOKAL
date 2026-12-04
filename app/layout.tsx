import type { Metadata } from "next";
import { Geist, Geist_Mono, Crimson_Pro, Inter } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import WelcomeTour from "@/components/WelcomeTour";
import PageTip from "@/components/PageTip";
import GoogleOnboarding from "@/components/GoogleOnboarding";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const crimson = Crimson_Pro({ variable: "--font-crimson", subsets: ["latin"], style: ["normal", "italic"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Abode NG | Find your next home",
  description: "Find verified homes across Nigeria, with the total move-in cost upfront.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html suppressHydrationWarning
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${crimson.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}<Suspense fallback={null}><WelcomeTour /><PageTip /><GoogleOnboarding /></Suspense></body>
    </html>
  );
}
