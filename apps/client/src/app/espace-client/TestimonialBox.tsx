"use client";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { submitTestimonial } from "@/lib/actions/client";
export default function TestimonialBox() {
  return (
    <section className="card p-6"><h2 className="text-lg font-bold">Partagez votre expérience</h2><p className="text-sm text-muted">Vous avez terminé une prestation : votre témoignage pourra être publié sur l&apos;accueil après validation par notre équipe.</p>
      <ActionForm action={submitTestimonial} className="mt-4 space-y-3"><textarea name="body" required minLength={20} maxLength={600} rows={4} className="input" aria-label="Votre témoignage" /><SubmitButton>Envoyer mon témoignage</SubmitButton></ActionForm></section>
  );
}
