import { themeInitScript } from "./ThemeToggle";
/** Si le bouton mode sombre est désactivé par l'administration, le site reste en mode clair pour tout le monde. */
export default function ThemeScript({ enabled = true }: { enabled?: boolean }) {
  const code = enabled ? themeInitScript : "document.documentElement.classList.remove('dark')";
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
