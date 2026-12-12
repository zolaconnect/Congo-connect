"use client";
import Image from "next/image";
import { useState } from "react";
import { PLACEHOLDER } from "@/lib/images";

/** Image fournie par un utilisateur (Supabase Storage) — repli sur le visuel de marque si indisponible. */
export default function RemoteImage({ src, alt, sizes = "(min-width:1024px) 25vw, 50vw", className = "", ratio = "aspect-[4/3]", priority = false }:
  { src: string; alt: string; sizes?: string; className?: string; ratio?: string; priority?: boolean }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={`relative w-full overflow-hidden bg-surface2 ${ratio} ${className}`}>
      <Image src={broken ? PLACEHOLDER : src} alt={alt} fill sizes={sizes} priority={priority} loading={priority ? undefined : "lazy"}
        onError={() => setBroken(true)} className="object-cover" unoptimized={broken} />
    </div>
  );
}
