import { requireRole } from "@/lib/auth";
import NotificationsList from "@/components/NotificationsList";
export const metadata = { title: "Notifications" };
export default async function Page() { const s = await requireRole(["customer"]); return <NotificationsList userId={s.userId} />; }
