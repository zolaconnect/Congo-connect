import { requireRole } from "@/lib/auth";
import NotificationsList from "@/components/NotificationsList";
export const metadata = { title: "Notifications" };
export default async function Page() { const s = await requireRole(["provider"]); return <NotificationsList userId={s.userId} />; }
