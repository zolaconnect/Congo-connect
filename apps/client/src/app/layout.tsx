import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BottomNav from "@/components/BottomNav";
import ThemeScript from "@/components/ThemeScript";
import AnnouncementBar from "@/components/AnnouncementBar";
import MaintenanceScreen from "@/components/MaintenanceScreen";
import { SITE_URL } from "@/lib/supabase/env";
import { getLocale } from "@/lib/i18n";
import { getSession, homePathFor } from "@/lib/auth";
import { getSiteConfig } from "@/lib/data";
import { feature, text } from "@/lib/features";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "CONGO CONNECT — Trouvez un professionnel de confiance près de chez vous", template: "%s | CONGO CONNECT" },
  description: "Trouvez, vérifiez et contactez des professionnels de proximité à Brazzaville : plomberie, électricité, informatique, coiffure, couture, livraison et plus.",
  applicationName: "CONGO CONNECT",
  openGraph: { type: "website", siteName: "CONGO CONNECT", locale: "fr_CG", images: [{ url: "/images/brand/logo-congo-connect.jpg", width: 900, height: 600 }] },
  alternates: { canonical: "/" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#000000" }] };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, cfg, session] = await Promise.all([getLocale(), getSiteConfig(), getSession()]);
  const maintenance = feature(cfg, "maintenance_mode");
  return (
    <html lang={locale} suppressHydrationWarning>
      <head><ThemeScript enabled={feature(cfg, "feature_theme_toggle")} /></head>
      <body className="min-h-dvh">
        {maintenance ? <MaintenanceScreen message={text(cfg, "maintenance_message")} /> : (
          <>
            <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-brandink">Aller au contenu</a>
            <AnnouncementBar text={text(cfg, "announcement")} />
            <Header />
            <main id="contenu" className="pb-20 md:pb-0">{children}</main>
            <Footer />
            <BottomNav accountHref={session ? homePathFor(session.profile.role) : "/connexion"} accountLabel={session ? "Mon espace" : "Compte"} />
          </>
        )}
      </body>
    </html>
  );
}
