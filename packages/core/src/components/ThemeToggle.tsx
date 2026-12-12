"use client";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export const themeInitScript = `(function(){try{var t=localStorage.getItem('cc-theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d)}catch(e){}})()`;

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  return (
    <button type="button" className="btn-ghost btn-sm !min-h-10 !w-10 !px-0" aria-label={dark ? "Activer le mode clair" : "Activer le mode sombre"}
      onClick={() => { const n = !dark; setDark(n); document.documentElement.classList.toggle("dark", n); try { localStorage.setItem("cc-theme", n ? "dark" : "light"); } catch {} }}>
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
