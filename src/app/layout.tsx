import type { Metadata, Viewport } from "next";
import { Gabarito, Lilita_One, Martian_Mono, Rubik } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SiteJsonLd } from "@/components/json-ld";
import { SITE } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next";
import { AuthProvider } from "@/lib/auth";
import "./globals.css";

// Lilita One for plaques, buttons and big numbers, as in game menus; Rubik for everything you read.
const body = Rubik({ variable: "--font-body", subsets: ["latin"], display: "swap" });
const display = Lilita_One({ variable: "--font-display", subsets: ["latin"], weight: "400", display: "swap" });
// The wordmark and footer keep the original brand face; the board's coordinates use the mono.
const brand = Gabarito({ variable: "--font-brand", subsets: ["latin"], weight: ["800"], display: "swap" });
const mono = Martian_Mono({ variable: "--font-mono", subsets: ["latin"], axes: ["wdth"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Free Daily Chess Puzzles: 6 new puzzles every day",
    template: "%s | Free Daily Chess Puzzles",
  },
  description: SITE.description,
  applicationName: SITE.name,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE.name, url: SITE.url },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e3e6ea" },
    { media: "(prefers-color-scheme: dark)", color: "#141518" },
  ],
};

// Applies the saved or system theme before first paint.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t;var b=localStorage.getItem('fdcp:board');if(b)document.documentElement.dataset.board=b}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${body.variable} ${brand.variable} ${mono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <SiteJsonLd />
        <AuthProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}
