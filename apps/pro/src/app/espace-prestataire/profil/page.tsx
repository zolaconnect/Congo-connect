import { requireRole } from "@/lib/auth";
import { getMyProvider } from "@/lib/provider";
import { getCategoryTree, getZones } from "@/lib/data";
import ProviderProfileForm from "@/components/ProviderProfileForm";
import { redirect } from "next/navigation";
export const metadata = { title: "Mon profil" };
export default async function Page() {
  const s = await requireRole(["provider"]); const p = await getMyProvider(s.userId); if (!p) redirect("/");
  const [{ roots }, zones] = await Promise.all([getCategoryTree(), getZones()]);
  return <ProviderProfileForm p={p} categories={roots} zones={zones} userId={s.userId} avatar={s.profile.avatar_url} />;
}
