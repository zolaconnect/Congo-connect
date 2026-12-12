"use client";
import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Loader } from "./Loader";

/** Réduit l'image (max 1600 px, WebP) avant envoi : économise les données mobiles. */
async function compress(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise((res) => c.toBlob((b) => res(b ?? file), "image/webp", 0.85));
}

type Props = { bucket: "public-images" | "private-documents" | "request-photos"; userId: string; folder: string; accept?: string; multiple?: boolean; label?: string; maxFiles?: number; onUploaded: (paths: string[], metas: { path: string; size: number; type: string }[]) => void | Promise<void> };

export default function ImageUploader({ bucket, userId, folder, accept = "image/jpeg,image/png,image/webp", multiple = false, label = "Choisir une image", maxFiles = 4, onUploaded }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    setErr(null); setBusy(true);
    try {
      const supabase = createClient(); const paths: string[] = []; const metas: { path: string; size: number; type: string }[] = [];
      for (const f of Array.from(files).slice(0, maxFiles)) {
        if (f.size > 12 * 1024 * 1024) throw new Error(`« ${f.name} » dépasse 12 Mo.`);
        const isPdf = f.type === "application/pdf";
        if (!isPdf && !f.type.startsWith("image/")) throw new Error("Formats acceptés : JPG, PNG, WebP" + (accept.includes("pdf") ? ", PDF" : "") + ".");
        const blob = isPdf ? f : await compress(f);
        const ext = isPdf ? "pdf" : "webp";
        const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: isPdf ? "application/pdf" : "image/webp", upsert: false });
        if (error) throw new Error(error.message.includes("exceeded") ? "Fichier trop volumineux." : "Envoi impossible : " + error.message);
        paths.push(path); metas.push({ path, size: blob.size, type: isPdf ? "application/pdf" : "image/webp" });
      }
      await onUploaded(paths, metas);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); if (input.current) input.current.value = ""; }
  }
  return (
    <div>
      <input ref={input} type="file" accept={accept} multiple={multiple} className="sr-only" id={`up-${folder}`} onChange={(e) => handle(e.target.files)} disabled={busy} />
      <label htmlFor={`up-${folder}`} className={`btn-outline cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>{busy ? <Loader /> : <Upload className="h-4 w-4" />}{busy ? "Envoi en cours…" : label}</label>
      {err && <p role="alert" className="mt-2 text-sm text-danger">{err}</p>}
    </div>
  );
}
