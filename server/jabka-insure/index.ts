// Жабката: изпраща запитване за каско / гражданска до застрахователите през Brevo.
// Получателите са само от фиксирания списък тук (не от клиента), отговорът отива на имейла на клиента (Reply-To).
// Тайни в Supabase: BREVO_API_KEY, JABKA_SENDER (потвърден подател в Brevo).
import { createClient } from "npm:@supabase/supabase-js@2";

const INS = [
  ["Алианц", "office@allianz.bg"],
  ["Бул Инс", "zastrahovam@bulins.bg"],
  ["Евроинс", "contact@euroins.com"],
  ["Лев Инс", "info@lev-ins.com"],
  ["ОЗК", "headoffice@ozk.bg"],
  ["Уника", "info@uniqa.bg"],
];
const KIND: Record<string, string> = { casco: "каско", go: "гражданска отговорност" };
const EMRE = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/i;
const PER_EMAIL = 3, PER_IP = 6; // на ден
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
async function sha(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return out({ error: "method" }, 405);
  let b: any;
  try { b = await req.json(); } catch { return out({ error: "bad_json" }, 400); }
  const email = String(b.email || "").trim().toLowerCase();
  const phone = String(b.phone || "").replace(/[^\d+ ]/g, "").slice(0, 20);
  const kind = String(b.kind || "");
  const text = String(b.text || "").slice(0, 5000);
  const car = String(b.car || "").slice(0, 120);
  if (!EMRE.test(email) || !KIND[kind] || text.length < 20) return out({ error: "bad_input" }, 400);
  let idx: number[] = Array.isArray(b.to) ? b.to.map(Number).filter((i: number) => Number.isInteger(i) && INS[i]) : INS.map((_, i) => i);
  idx = [...new Set(idx)];
  if (!idx.length) return out({ error: "no_recipients" }, 400);
  const photos = (Array.isArray(b.photos) ? b.photos : []).slice(0, 2)
    .filter((p: any) => typeof p?.b64 === "string" && p.b64.length < 1_600_000 && /^[A-Za-z0-9+/=]+$/.test(p.b64))
    .map((p: any, i: number) => ({ name: `talon-${i + 1}.jpg`, content: p.b64 }));

  const key = Deno.env.get("BREVO_API_KEY") || Deno.env.get("jabka"), sender = Deno.env.get("JABKA_SENDER");
  if (!key || !sender) return out({ error: "not_configured" }, 503);
  if (b.dry) return out({ ok: true, dry: true, to: idx.map((i) => INS[i][0]), photos: photos.length });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const ip = await sha((req.headers.get("x-forwarded-for") || "").split(",")[0].trim() + "|jabka");
  const since = new Date(Date.now() - 864e5).toISOString();
  const [{ count: ce }, { count: ci }] = await Promise.all([
    db.from("jabka_sends").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since),
    db.from("jabka_sends").select("id", { count: "exact", head: true }).eq("ip_hash", ip).gte("created_at", since),
  ]);
  if ((ce ?? 0) >= PER_EMAIL || (ci ?? 0) >= PER_IP) return out({ error: "limit" }, 429);

  const subject = `Запитване за ${KIND[kind]}${car ? " – " + car : ""}`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5">${esc(text).replace(/\n/g, "<br>").replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')}<hr><p style="color:#666;font-size:13px">Изпратено от приложението „Жабката“ от името на клиента. Отговорете на имейла (бутон „Отговор“) – отговорът отива директно до клиента: ${esc(email)}${phone ? ", тел. " + esc(phone) : ""}.</p></div>`;
  const msg: any = {
    sender: { name: "Жабката – запитване от клиент", email: sender },
    replyTo: { email },
    subject,
    htmlContent: html,
    textContent: text + `\n\n--\nИзпратено от „Жабката“ от името на клиента. Отговорете на ${email}${phone ? ", тел. " + phone : ""}.`,
    // test: само до подателя (собственика), не до застрахователите
    messageVersions: b.test ? [{ to: [{ email: sender }] }] : idx.map((i) => ({ to: [{ email: INS[i][1], name: INS[i][0] }] })),
  };
  if (photos.length) msg.attachment = photos;
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(msg),
  });
  if (!r.ok) { console.error("brevo", r.status, await r.text()); return out({ error: "send_failed" }, 502); }
  if (!b.test) await db.from("jabka_sends").insert({ email, ip_hash: ip, kind, recipients: idx.length });
  return out({ ok: true, test: !!b.test, sent: b.test ? ["тест"] : idx.map((i) => INS[i][0]) });
});
