import type { Metadata } from "next";
import PageShell from "@/components/Prose";
import { getFaqs } from "@/lib/data";
export const revalidate = 60;
export const metadata: Metadata = { title: "FAQ", alternates: { canonical: "/faq" } };
export default async function Page() {
  const faqs = await getFaqs();
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) };
  return (
    <PageShell title="Questions fréquentes">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="divide-y divide-line rounded-2xl border border-line bg-surface">{faqs.map((f) => <details key={f.id} className="group p-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{f.question}<span className="text-brand transition group-open:rotate-45" aria-hidden>+</span></summary><p className="mt-3 text-sm text-muted">{f.answer}</p></details>)}</div>
    </PageShell>
  );
}
