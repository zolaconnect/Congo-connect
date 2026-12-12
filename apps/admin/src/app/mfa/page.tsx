import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser, STAFF, safeNext, homePathFor } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/Logo";
import MfaForm from "@/components/MfaForm";
export const metadata: Metadata = { title: "Double authentification", robots: { index: false, follow: false } };

/** Étape obligatoire pour tout compte du personnel : code à usage unique (application d'authentification). */
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams; const next = safeNext(sp.next, "/admin");
  const s = await requireUser("/mfa");
  if (!STAFF.includes(s.profile.role)) redirect(homePathFor(s.profile.role));
  const sb = await createClient();
  const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (data?.currentLevel === "aal2") redirect(next);
  const { data: f } = await sb.auth.mfa.listFactors();
  const factor = f?.totp?.find((x) => x.status === "verified");
  return (
    <main className="container-x grid min-h-[80vh] place-items-center py-10">
      <div className="card w-full max-w-md p-8">
        <Logo sub="ADMIN" />
        <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-brand">Zone réservée</p>
        <h1 className="mt-1 text-2xl font-extrabold">Double authentification</h1>
        <MfaForm next={next} factorId={factor?.id ?? null} />
      </div>
    </main>
  );
}
