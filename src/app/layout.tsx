import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { Providers } from "./providers";
import "./globals.css";

// globals.css maps Tailwind's font-sans to --font-sans, so the variable must
// have exactly that name.
const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Headings: a soft, characterful serif. Its SOFT and WONK axes are used in
// globals.css to give it a warm, hand-set feel.
const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Replan", template: "%s · Replan" },
  description: "Goals that adapt when life happens.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: next-themes sets the theme class on <html>
    // before React loads (to avoid a flash of the wrong theme), so the server
    // HTML and the first client render legitimately differ here.
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <Providers>
          <SiteHeader />
          <main className="flex flex-1 flex-col">{children}</main>
        </Providers>
        {/* Vercel Web Analytics: cookieless page-view counts. Only sends data
            on Vercel deployments; in development it just logs. */}
        <Analytics />
      </body>
    </html>
  );
}
