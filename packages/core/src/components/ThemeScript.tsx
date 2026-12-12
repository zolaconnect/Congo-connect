import { themeInitScript } from "./ThemeToggle";
export default function ThemeScript() { return <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />; }
