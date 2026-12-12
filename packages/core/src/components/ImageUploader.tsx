"use client";
import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Loader } from "./Loader";

/** Réduit l'image (max 1600 px, WebP) avant envoi : économise les données mobiles.
 *  En cas d'échec (format, mémoire), renvoie le fichier d'origine s'il est JPG/PNG/WebP. */
async function compress(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(bmp.width * scale)); c.height = Math.max(1, Math.round(bmp.height * scale));
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const out = await new Promise<Blob | null>((res) => c.toBlob((b) => res(b), "image/webp", 0.85));
    if (out && out.type === "image/webp") return out;
  } catch { /* repli ci-dessous */ }
  if (["image/jpeg", "image/png", "image/webp"].includes(file.type)) return file;
  throw new Error("Image illisible. Utilisez un fichier JPG, PNG ou WebP.");
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Props = { bucket: "public-images" | "private-documents" | "request-photos"; userId: string; folder: string; accept?: string; multiple?: boolean; label?: string; maxFiles?: number; onUploaded: (paths: string[], metas: { path: string; size: number; type: string }[]) => void | Promise<void> };

export default function ImageUploader({ bucket, userId, folder, accept = "image/jpeg,image/png,image/webp", multiple = false, label = "Choisir une image", maxFiles = 4, onUploaded }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    setErr(null); setBusy(true);
    const supabase = createClient(); const paths: string[] = []; const metas: { path: string; size: number; type: string }[] = []; const errors: string[] = [];
    for (const f of Array.from(files).slice(0, maxFiles)) {
      try {
        if (f.size > 12 * 1024 * 1024) throw new Error(`« ${f.name} » dépasse 12 Mo.`);
        const isPdf = f.type === "application/pdf";
        if (!isPdf && !f.type.startsWith("image/")) throw new Error("Formats acceptés : JPG, PNG, WebP" + (accept.includes("pdf") ? ", PDF" : "") + ".");
        const blob = isPdf ? f : await compress(f);
        const type = isPdf ? "application/pdf" : (blob.type || "image/webp");
        const ext = isPdf ? "pdf" : type === "image/png" ? "png" : type === "image/jpeg" ? "jpg" : "webp";
        const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`;
        let lastMsg = "";
        let ok = false;
        for (let attempt = 0; attempt < 3 && !ok; attempt++) {
          const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: type, upsert: true });
          if (!error) { ok = true; break; }
          lastMsg = error.message;
          if (/exceeded|size|mime|not allowed|policy|row-level/i.test(lastMsg)) break; // erreur définitive : inutile de réessayer
          await sleep(600 * (attempt + 1)); // erreur réseau passagère : on réessaie
        }
        if (!ok) throw new Error(/exceeded|size/i.test(lastMsg) ? "Fichier trop volumineux." : "Envoi impossible : " + lastMsg);
        paths.push(path); metas.push({ path, size: blob.size, type });
      } catch (e) { errors.push((e as Error).message); }
    }
    try { if (paths.length) await onUploaded(paths, metas); }
    catch (e) { errors.push((e as Error).message); }
    if (errors.length) setErr(errors[0] + (paths.length ? ` (${paths.length} fichier(s) envoyé(s) quand même.)` : ""));
    setBusy(false); if (input.current) input.current.value = "";
  }
  return (
    <div>
      <input ref={input} type="file" accept={accept} multiple={multiple} className="sr-only" id={`up-${folder}`} onChange={(e) => handle(e.target.files)} disabled={busy} />
      <label htmlFor={`up-${folder}`} className={`btn-outline cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>{busy ? <Loader /> : <Upload className="h-4 w-4" />}{busy ? "Envoi en cours…" : label}</label>
      {err && <p role="alert" className="mt-2 text-sm text-danger">{err}</p>}
    </div>
  );
}
