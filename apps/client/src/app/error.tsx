"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <div className="container-x grid min-h-[60vh] place-items-center py-20 text-center"><div><h1 className="text-2xl font-bold">Un problème est survenu</h1><p className="mt-2 text-muted">Nous n&apos;avons pas pu afficher cette page. Réessayez dans un instant.</p><button onClick={reset} className="btn-primary mt-6">Réessayer</button></div></div>;
}
