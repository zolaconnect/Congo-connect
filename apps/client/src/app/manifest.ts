import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CONGO CONNECT — Services", short_name: "CONGO CONNECT", description: "Trouvez un professionnel de confiance près de chez vous, à Brazzaville.",
    start_url: "/", display: "standalone", background_color: "#fbfcf8", theme_color: "#0f7a3c", lang: "fr",
    icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
