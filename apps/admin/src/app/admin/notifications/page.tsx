import { requireRole, STAFF } from "@/lib/auth";
import NotificationsList from "@/components/NotificationsList";
export default async function Page() { const s = await requireRole(STAFF); return <NotificationsList userId={s.userId} />; }
