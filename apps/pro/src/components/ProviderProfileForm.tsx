"use client";
import { useActionState } from "react";
import { SubmitButton } from "@/components/ActionForm";
import ImageUploader from "@/components/ImageUploader";
import { saveProviderProfile, setAvatar } from "@/lib/actions/provider";
import { PRICE_UNITS } from "@/lib/format";
import type { MyProvider } from "@/lib/provider";
import type { Category } from "@/lib/categories";
import type { Zone } from "@/lib/data";
import { useState } from "react";

export default function ProviderProfileForm({ p, categories, zones, userId, avatar }: { p: MyProvider; categories: Category[]; zones: Zone[]; userId: string; avatar: string | null }) {
  const [state, action] = useActionState(saveProviderProfile, null);
  const [avMsg, setAvMsg] = useState<string | null>(null);
  const fe = (k: string) => state?.fieldErrors?.[k] ? <p className="mt-1 text-xs text-danger">{state.fieldErrors[k]}</p> : null;
  const cities = Object.groupBy(zones, (z) => z.city);
  return (
    <div className="space-y-6">
      <section className="card flex flex-wrap items-center gap-5 p-6">
        {avatar ? <img src={avatar} alt="Ma photo de profil" width={80} height={80} className="h-20 w-20 rounded-2xl border border-line object-cover" /> : <span className="grid h-20 w-20 place-items-center rounded-2xl bg-brand/15 text-2xl font-extrabold text-brand" aria-hidden>{p.business_name.slice(0, 2).toUpperCase()}</span>}
        <div><h2 className="font-bold">Photo de profil</h2><p className="mb-2 text-sm text-muted">Une vraie photo (visage ou logo) inspire confiance. Elle sera réduite automatiquement.</p>
          <ImageUploader bucket="public-images" userId={userId} folder="avatar" label="Changer la photo" onUploaded={async (paths) => { const r = await setAvatar(paths[0]); setAvMsg(r?.error ?? r?.message ?? null); }} />{avMsg && <p className="mt-1 text-sm text-muted">{avMsg}</p>}</div>
      </section>
      <form action={action} className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="business_name">Nom commercial</label><input id="business_name" name="business_name" defaultValue={p.business_name} required minLength={2} maxLength={100} className="input" />{fe("business_name")}</div>
          <div><label className="label" htmlFor="headline">Accroche</label><input id="headline" name="headline" defaultValue={p.headline} maxLength={140} placeholder="Ex. Plombier agréé, intervention rapide" className="input" /></div>
        </div>
        <div><label className="label" htmlFor="bio">Présentation</label><textarea id="bio" name="bio" defaultValue={p.bio} required minLength={30} maxLength={3000} rows={6} className="input" placeholder="Votre parcours, vos spécialités, votre façon de travailler…" />{fe("bio")}</div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="category_id">Catégorie professionnelle</label><select id="category_id" name="category_id" defaultValue={p.category_id ?? ""} required className="input"><option value="" disabled>Choisir…</option>{categories.map((r) => <optgroup key={r.slug} label={r.name}>{r.children?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}</select>{fe("category_id")}</div>
          <div><label className="label" htmlFor="skills">Compétences <span className="font-normal text-muted">(séparées par des virgules)</span></label><input id="skills" name="skills" defaultValue={p.skills.join(", ")} maxLength={600} placeholder="fuites, chauffe-eau, sanitaires" className="input" /></div>
          <div><label className="label" htmlFor="zone_id">Zone de base</label><select id="zone_id" name="zone_id" defaultValue={p.zone_id ?? ""} required className="input"><option value="" disabled>Choisir…</option>{Object.entries(cities).map(([c, l]) => <optgroup key={c} label={c}>{l!.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</optgroup>)}</select>{fe("zone_id")}</div>
          <div><label className="label" htmlFor="quartier">Quartier</label><input id="quartier" name="quartier" defaultValue={p.quartier ?? ""} maxLength={80} className="input" /><p className="hint">Seul le quartier est affiché publiquement, jamais votre adresse exacte.</p></div>
        </div>
        <fieldset><legend className="label">Zones d&apos;intervention</legend><div className="grid gap-2 sm:grid-cols-3">{zones.map((z) => <label key={z.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="intervention" value={z.id} defaultChecked={p.intervention_zone_ids.includes(z.id)} className="h-4 w-4 accent-[var(--brand)]" />{z.name}</label>)}</div></fieldset>
        <div className="grid gap-4 sm:grid-cols-4">
          <div><label className="label" htmlFor="price_from">Tarif min (FCFA)</label><input id="price_from" name="price_from" type="number" min={0} step={500} defaultValue={p.price_from ?? ""} className="input" /></div>
          <div><label className="label" htmlFor="price_to">Tarif max (FCFA)</label><input id="price_to" name="price_to" type="number" min={0} step={500} defaultValue={p.price_to ?? ""} className="input" />{fe("price_to")}</div>
          <div><label className="label" htmlFor="price_unit">Par</label><select id="price_unit" name="price_unit" defaultValue={p.price_unit} className="input">{PRICE_UNITS.map((u) => <option key={u}>{u}</option>)}</select></div>
          <div><label className="label" htmlFor="availability">Disponibilité</label><select id="availability" name="availability" defaultValue={p.availability} className="input"><option value="available">Disponible</option><option value="busy">Occupé</option><option value="unavailable">Indisponible</option></select></div>
        </div>
        <div><label className="label" htmlFor="whatsapp">Numéro WhatsApp</label><input id="whatsapp" name="whatsapp" defaultValue={p.whatsapp ?? ""} inputMode="tel" placeholder="+242 06 123 4567" className="input" />{fe("whatsapp")}<p className="hint">Visible uniquement par les utilisateurs connectés qui cliquent sur « Contacter sur WhatsApp ».</p></div>
        <div aria-live="polite">{state?.error && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>}{state?.ok && <p className="rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">{state.message}</p>}</div>
        <SubmitButton pendingText="Enregistrement…">Enregistrer le profil</SubmitButton>
      </form>
    </div>
  );
}
