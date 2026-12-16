import { Logo } from "./Logo";
/** Page d'attente affichée quand l'administration active le mode maintenance. */
export default function MaintenanceScreen({ message }: { message: string }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-md">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-10 text-3xl font-bold tracking-tight">Maintenance en cours</h1>
        <p className="mt-3 text-muted">{message}</p>
      </div>
    </main>
  );
}
