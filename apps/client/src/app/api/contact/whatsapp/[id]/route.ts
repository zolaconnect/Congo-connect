import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { waLink } from "@/lib/phone";

/**
 * Le numéro WhatsApp n'est jamais envoyé dans le HTML public : il faut être connecté, le clic est journalisé
 * (traçabilité en cas d'arnaque) et limité en débit contre le moissonnage de numéros.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.profile.status !== "active") {
    const u = new URL("/connexion", req.url); u.searchParams.set("next", req.headers.get("referer") ? new URL(req.headers.get("referer")!).pathname : "/"); return NextResponse.redirect(u);
  }
  if (!(await rateLimit(`wa:${session.userId}`, 30, 3600))) return new NextResponse("Trop de demandes. Réessayez plus tard.", { status: 429 });
  const admin = createAdminClient();
  if (!admin) return new NextResponse("Service de contact non configuré.", { status: 503 });
  const { data: prov } = await admin.from("providers").select("id,whatsapp,business_name,listing_status,user_id").eq("id", id).maybeSingle();
  if (!prov || prov.listing_status !== "published" || !prov.whatsapp) return new NextResponse("Contact WhatsApp indisponible pour ce professionnel.", { status: 404 });
  if (session.profile.role === "customer") {
    const sb = await createClient();
    await sb.from("contact_events").insert({ customer_id: session.userId, provider_id: prov.id, channel: "whatsapp" });
  }
  return NextResponse.redirect(waLink(prov.whatsapp, `Bonjour ${prov.business_name}, je vous contacte depuis CONGO CONNECT.`));
}
