"use client";
import Image from "next/image";
import { useState } from "react";
import { blurOf, focalOf, imageSrc, PLACEHOLDER } from "@/lib/images";

/**
 * Image de métier (banque locale) — format paysage, object-fit: cover, lazy loading, flou de chargement,
 * point focal pour préserver les visages, repli automatique si le fichier est absent.
 * Aucun texte n'est jamais superposé à la photographie.
 */
export default function TradeImage({ file, alt, sizes = "(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw", priority = false, className = "", ratio = "aspect-[4/3]", hover = true }:
  { file?: string | null; alt: string; sizes?: string; priority?: boolean; className?: string; ratio?: string; hover?: boolean }) {
  const [broken, setBroken] = useState(false);
  const src = broken ? PLACEHOLDER : imageSrc(file);
  const blur = !broken ? blurOf(file) : undefined;
  return (
    <div className={`relative w-full overflow-hidden bg-surface2 ${ratio} ${hover ? "img-zoom" : ""} ${className}`}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} loading={priority ? undefined : "lazy"}
        placeholder={blur ? "blur" : "empty"} blurDataURL={blur} onError={() => setBroken(true)}
        className="object-cover" style={{ objectPosition: focalOf(file) }} unoptimized={broken} />
    </div>
  );
}
