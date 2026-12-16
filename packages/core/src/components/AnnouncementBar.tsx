/** Bandeau d'annonce éditable depuis l'administration (vide = invisible). */
export default function AnnouncementBar({ text }: { text: string }) {
  if (!text) return null;
  return <div role="status" className="bg-brand px-4 py-2 text-center text-sm font-medium text-brandink">{text}</div>;
}
