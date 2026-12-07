import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk, Noto_Sans_Arabic, Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { LocaleProvider } from "@/components/locale-provider";
import { APP_NAME, APP_VERSION } from "@/lib/version";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoArabic = Noto_Sans_Arabic({ variable: "--font-arabic", subsets: ["arabic", "latin"], display: "swap" });

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} · متجر الشحن الرقمي الموريتاني`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    "متجر أمير شوب للشحن الرقمي في موريتانيا. اختر الباقة، أرسل طلبك، وتابع مع المساعد الشخصي أو الإدارة عبر الدردشة.",
  keywords: [
    "شحن ألعاب",
    "Amir Shop",
    "موريتانيا",
    "PUBG Mobile UC",
    "Free Fire diamonds",
    "eFootball coins",
    "FC Mobile points",
    "شحن ألعاب موريتانيا",
  ],
  openGraph: {
    title: `${APP_NAME} · شحن رقمي موريتاني`,
    description:
      "متجر الشحن الرقمي الموريتاني — باقات ألعاب وخدمات رقمية.",
    siteName: APP_NAME,
    type: "website",
  },
  // v1.21.0: PWA — manifest (installable + syarat push iOS 16.4+) dan ikon.
  // v1.22.3: favicon di-cache browser secara agresif — query ?v memaksa
  // pengambilan ulang setiap rilis (memperbaiki ikon Z scaffold yang nyangkut).
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: `/logo.svg?v=${APP_VERSION}`, type: "image/svg+xml" },
    ],
    apple: [{ url: `/logo.png?v=${APP_VERSION}`, sizes: "256x256", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: APP_NAME,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9f7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1b1f" },
  ],
};

/** v1.21.0: pasang palet warna tersimpan SEBELUM paint pertama (anti-flash).
 *  Amber (bawaan) tidak memasang atribut apa pun — desain dasar tak berubah. */
const PALETTE_BOOT = `(function(){try{var p=localStorage.getItem("nexa-palette");if(p==="emerald"||p==="violet"||p==="rose"||p==="sunset")document.documentElement.setAttribute("data-palette",p)}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} ${notoArabic.variable} ${inter.variable} font-sans antialiased bg-background text-foreground`}
        data-app-version={APP_VERSION}
      >
        <script dangerouslySetInnerHTML={{ __html: PALETTE_BOOT }} />
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
          <LocaleProvider>
            {children}
          </LocaleProvider>
          <Toaster position="top-center" richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
