"use client";
import { useState } from "react";
import ImageUploader from "@/components/ImageUploader";
import { addPortfolio } from "@/lib/actions/provider";

export default function GalleryUploader({ userId, remaining }: { userId: string; remaining: number }) {
  const [msg, setMsg] = useState<string | null>(null);
  if (remaining <= 0) return <p className="rounded-lg border border-warn/40 bg-warn/10 p-3 text-sm">Limite de photos atteinte.</p>;
  return (<div><ImageUploader bucket="public-images" userId={userId} folder="portfolio" multiple maxFiles={Math.min(remaining, 6)} label="Ajouter des photos de réalisations" onUploaded={async (paths) => { const r = await addPortfolio(paths); setMsg(r?.error ?? r?.message ?? null); }} />{msg && <p className="mt-2 text-sm text-muted">{msg}</p>}<p className="hint">{remaining} emplacement(s) restant(s). Ne publiez que de vraies photos de votre travail.</p></div>);
}
