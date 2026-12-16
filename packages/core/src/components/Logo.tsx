import Link from "next/link";
/** Emblème officiel CONGO CONNECT (fichier fourni par le fondateur : public/images/logo-mark.jpg). */
export function LogoMark({ size = 44 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/images/logo-mark.jpg" alt="" width={Math.round(size * 1.6)} height={size} className="rounded-md" style={{ height: size, width: "auto" }} />;
}
export function Logo({ className = "", sub = "SERVICES" }: { className?: string; sub?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-3 ${className}`} aria-label={`CONGO CONNECT ${sub} — accueil`}>
      <LogoMark />
      <span className="leading-none"><span className="block whitespace-nowrap text-[17px] font-bold tracking-tight">CONGO CONNECT</span><span className="mt-1 block text-[10px] font-semibold tracking-[.3em] text-muted">{sub}</span></span>
    </Link>
  );
}
