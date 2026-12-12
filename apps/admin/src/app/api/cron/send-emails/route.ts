import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const safeEq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Envoie les e-mails en file (email_outbox) via Resend. Protégé par CRON_SECRET. Sans RESEND_API_KEY : rien n'est envoyé (et c'est dit). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEq(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const key = process.env.RESEND_API_KEY; if (!key) return NextResponse.json({ sent: 0, note: "RESEND_API_KEY absente : aucun e-mail envoyé." });
  const sb = createAdminClient(); if (!sb) return NextResponse.json({ error: "service key missing" }, { status: 500 });
  const { data: on } = await sb.from("site_settings").select("value").eq("key", "email_enabled").maybeSingle();
  if (on?.value !== true) return NextResponse.json({ sent: 0, note: "email_enabled = false dans les paramètres." });
  const { data: rows } = await sb.from("email_outbox").select("*").eq("status", "queued").lt("attempts", 3).order("created_at").limit(25);
  let sent = 0, failed = 0;
  for (const m of rows ?? []) {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "CONGO CONNECT <onboarding@resend.dev>", to: [m.to_email], subject: m.subject, text: m.body, html: `<p>${esc(m.body).replace(/\n/g, "<br>")}</p>` }) });
    if (r.ok) { sent++; await sb.from("email_outbox").update({ status: "sent", sent_at: new Date().toISOString(), attempts: m.attempts + 1 }).eq("id", m.id); }
    else { failed++; const err = (await r.text()).slice(0, 300); await sb.from("email_outbox").update({ attempts: m.attempts + 1, status: m.attempts + 1 >= 3 ? "failed" : "queued", error: err }).eq("id", m.id); }
  }
  return NextResponse.json({ sent, failed });
}
