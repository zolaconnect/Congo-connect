import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import ProHeader from "@/components/ProHeader";
import ProFooter from "@/components/ProFooter";
import ThemeScript from "@/components/ThemeScript";
import AnnouncementBar from "@/components/AnnouncementBar";
import MaintenanceScreen from "@/components/MaintenanceScreen";
import { SITE_URL } from "@/lib/supabase/env";
import { getLocale } from "@/lib/i18n";
import { getSiteConfig } from "@/lib/data";
import { feature, text } from "@/lib/features";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "CONGO CONNECT Pro — Soyez trouvé par les clients de votre quartier", template: "%s | CONGO CONNECT Pro" },
  description: "Créez gratuitement votre profil professionnel, présentez vos services, faites vérifier votre identité et recevez des demandes de clients à Brazzaville.",
  applicationName: "CONGO CONNECT Pro",
  openGraph: { type: "website", siteName: "CONGO CONNECT Pro", locale: "fr_CG", images: [{ url: "/images/brand/logo-congo-connect.jpg", width: 900, height: 600 }] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#000000" }] };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, cfg] = await Promise.all([getLocale(), getSiteConfig()]);
  return (
    <html lang={locale} suppressHydrationWarning>
      <head><ThemeScript enabled={feature(cfg, "feature_theme_toggle")} /></head>
      <body className="min-h-dvh">
        {feature(cfg, "maintenance_mode") ? <MaintenanceScreen message={text(cfg, "maintenance_message")} /> : (
          <>
            <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-brandink">Aller au contenu</a>
            <AnnouncementBar text={text(cfg, "announcement")} />
            <ProHeader />
            <main id="contenu">{children}</main>
            <ProFooter />
          </>
        )}
      </body>
    </html>
  );
}
