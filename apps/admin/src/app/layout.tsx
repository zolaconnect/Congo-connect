import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import AdminHeader from "@/components/AdminHeader";
import ThemeScript from "@/components/ThemeScript";
import { SITE_URL } from "@/lib/supabase/env";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Administration", template: "%s | CONGO CONNECT Admin" },
  applicationName: "CONGO CONNECT Administration",
  robots: { index: false, follow: false, nocache: true },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b2f1b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head><ThemeScript /></head>
      <body className="min-h-dvh">
        <AdminHeader />
        <main id="contenu">{children}</main>
      </body>
    </html>
  );
}
