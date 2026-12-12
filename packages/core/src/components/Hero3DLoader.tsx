"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
const Hero3D = dynamic(() => import("./Hero3D"), { ssr: false });

/** Charge la 3D seulement sur écrans ≥ 768 px et hors économie de données : pas de coût pour les mobiles. */
export default function Hero3DLoader({ className = "" }: { className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (window.matchMedia("(min-width: 768px)").matches && !conn?.saveData) setOn(true);
  }, []);
  return <div className={className} aria-hidden>{on && <Hero3D />}</div>;
}
