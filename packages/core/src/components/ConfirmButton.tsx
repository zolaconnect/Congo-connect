"use client";
/** Bouton de formulaire avec confirmation avant action sensible (suppression, sanction…). */
export default function ConfirmButton({ children, confirm, className = "btn-ghost btn-sm text-danger" }: { children: React.ReactNode; confirm: string; className?: string }) {
  return <button type="submit" className={className} onClick={(e) => { if (!window.confirm(confirm)) e.preventDefault(); }}>{children}</button>;
}
