import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ThemeScript from "@/components/ThemeScript";
import { SITE_URL } from "@/lib/supabase/env";
import { getLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "CONGO CONNECT — Trouvez un professionnel de confiance près de chez vous", template: "%s | CONGO CONNECT" },
  description: "Trouvez, vérifiez et contactez des professionnels de proximité à Brazzaville : plomberie, électricité, informatique, coiffure, couture, livraison et plus.",
  applicationName: "CONGO CONNECT",
  openGraph: { type: "website", siteName: "CONGO CONNECT", locale: "fr_CG", images: [{ url: "/images/brand/logo-congo-connect.jpg", width: 900, height: 600 }] },
  alternates: { canonical: "/" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#fbfcf8" }, { media: "(prefers-color-scheme: dark)", color: "#07130d" }] };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head><ThemeScript /></head>
      <body className="min-h-dvh">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-brandink">Aller au contenu</a>
        <Header />
        <main id="contenu">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
