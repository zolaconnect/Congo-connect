import { ProviderGridSkeleton } from "@/components/ProviderCard";
export default function Loading() { return <div className="container-x py-12" aria-busy="true" aria-label="Chargement"><div className="skeleton mb-8 h-10 w-1/3 rounded-xl" /><ProviderGridSkeleton /></div>; }
