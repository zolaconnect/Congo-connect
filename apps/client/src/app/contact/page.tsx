import type { Metadata } from "next";
import PageShell from "@/components/Prose";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { sendContactMessage } from "@/lib/actions/common";
import { getPublicSettings } from "@/lib/data";
export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };
export default async function Page() {
  const s = await getPublicSettings();
  return (
    <PageShell title="Contact" intro="Une question, une suggestion, un partenariat ? Écrivez-nous. Pour signaler un profil, utilisez plutôt le bouton « Signaler ».">
      <ActionForm action={sendContactMessage} resetOnSuccess className="card space-y-4 p-6">
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <div className="grid gap-4 sm:grid-cols-2"><div><label className="label" htmlFor="name">Nom</label><input id="name" name="name" required minLength={2} maxLength={100} className="input" /></div><div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required className="input" /></div></div>
        <div><label className="label" htmlFor="subject">Sujet</label><input id="subject" name="subject" required minLength={3} maxLength={150} className="input" /></div>
        <div><label className="label" htmlFor="message">Message</label><textarea id="message" name="message" required minLength={10} maxLength={4000} rows={6} className="input" /></div>
        <SubmitButton>Envoyer</SubmitButton>
      </ActionForm>
      {(s.contact_email || s.support_whatsapp) && <p className="text-sm text-muted">{s.contact_email && <>E-mail : <a className="text-brand" href={`mailto:${s.contact_email}`}>{s.contact_email}</a> </>}{s.support_whatsapp && <>· WhatsApp : {s.support_whatsapp}</>}</p>}
    </PageShell>
  );
}
