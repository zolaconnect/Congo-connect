import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import ProHeader from "@/components/ProHeader";
import ProFooter from "@/components/ProFooter";
import ThemeScript from "@/components/ThemeScript";
import { SITE_URL } from "@/lib/supabase/env";
import { getLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "CONGO CONNECT Pro — Soyez trouvé par les clients de votre quartier", template: "%s | CONGO CONNECT Pro" },
  description: "Créez gratuitement votre profil professionnel, présentez vos services, faites vérifier votre identité et recevez des demandes de clients à Brazzaville.",
  applicationName: "CONGO CONNECT Pro",
  openGraph: { type: "website", siteName: "CONGO CONNECT Pro", locale: "fr_CG", images: [{ url: "/images/brand/logo-congo-connect.jpg", width: 900, height: 600 }] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#fbfcf8" }, { media: "(prefers-color-scheme: dark)", color: "#07130d" }] };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head><ThemeScript /></head>
      <body className="min-h-dvh">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-brandink">Aller au contenu</a>
        <ProHeader />
        <main id="contenu">{children}</main>
        <ProFooter />
      </body>
    </html>
  );
}
