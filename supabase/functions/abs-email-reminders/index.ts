import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c] || c));
}
function isoWeekKey(date: Date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json({ error: "Server configuration is incomplete." }, 500);

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // GET only shows a confirmation page. Email scanners must not unsubscribe someone automatically.
  if (req.method === "GET") {
    const token = new URL(req.url).searchParams.get("unsubscribe");
    if (!token || token.length < 40 || token.length > 100) return json({ error: "Invalid unsubscribe link." }, 400);
    const safeToken = token.replace(/[^a-f0-9]/gi, "");
    if (safeToken.length !== token.length) return json({ error: "Invalid unsubscribe link." }, 400);
    const html = `<!doctype html><meta charset="utf-8"><title>ABS</title><main style="font:16px system-ui;max-width:560px;margin:48px auto;padding:16px"><h2>Berhenti menerima pengingat ABS?</h2><p>Tekan tombol di bawah untuk menonaktifkan pengingat email belajar dan Weekly Challenge.</p><button id="stop" style="background:#6856c9;color:white;border:0;padding:12px 18px;border-radius:8px">Ya, berhenti berlangganan</button><p id="result"></p></main><script>document.getElementById("stop").onclick=async()=>{const b=document.getElementById("stop");b.disabled=true;const r=await fetch(location.href,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"unsubscribe",token:"${safeToken}"})});document.getElementById("result").textContent=r.ok?"Pengingat email ABS sudah dinonaktifkan.":"Link tidak valid atau proses gagal.";b.textContent=r.ok?"Berhasil":"Coba lagi";};</script>`;
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  let body: { campaign?: string; action?: string; token?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON." }, 400); }

  // Unsubscribe requires the random per-registration token and an explicit button press.
  if (body.action === "unsubscribe") {
    const token = String(body.token || "");
    if (!/^[a-f0-9]{64}$/i.test(token)) return json({ error: "Invalid unsubscribe token." }, 400);
    const { data, error } = await supabase
      .from("registrations")
      .update({ email_reminders_consent: false, email_reminders_consent_at: null })
      .eq("email_reminders_unsubscribe_token", token)
      .select("id")
      .maybeSingle();
    if (error) return json({ error: "Could not update reminder preference." }, 500);
    if (!data) return json({ error: "Unsubscribe token not found." }, 404);
    return json({ success: true });
  }

  // Only a scheduled server-to-server call holding the service-role key can send emails.
  if (req.headers.get("authorization") !== `Bearer ${serviceKey}`) return json({ error: "Unauthorized." }, 401);

  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("RESEND_FROM_EMAIL");
  const siteUrl = Deno.env.get("ABS_SITE_URL") || "";
  if (!resendKey || !from) return json({ error: "Email provider is not configured yet." }, 503);

  const campaign = body.campaign;
  if (campaign !== "weekly_challenge" && campaign !== "study_reminder") return json({ error: "Unsupported campaign." }, 400);

  const now = new Date();
  const periodKey = isoWeekKey(now);
  const { data: recipients, error: recipientError } = await supabase
    .from("registrations")
    .select("id,full_name,email,email_reminders_unsubscribe_token")
    .eq("email_reminders_consent", true)
    .in("status", ["accepted", "active"])
    .not("email", "is", null);

  if (recipientError) return json({ error: "Could not load opted-in recipients." }, 500);

  let sent = 0, skipped = 0, failed = 0;
  for (const recipient of recipients || []) {
    const email = String(recipient.email || "").trim();
    if (!email || !email.includes("@")) { skipped++; continue; }

    const { data: existing } = await supabase
      .from("abs_email_delivery_log")
      .select("id,status")
      .eq("registration_id", recipient.id)
      .eq("campaign", campaign)
      .eq("period_key", periodKey)
      .maybeSingle();

    if (existing?.status === "sent" || existing?.status === "processing") { skipped++; continue; }

    let logId = existing?.id;
    if (logId) {
      const { error } = await supabase.from("abs_email_delivery_log")
        .update({ status: "processing", error_message: null }).eq("id", logId);
      if (error) { failed++; continue; }
    } else {
      const { data: inserted, error } = await supabase.from("abs_email_delivery_log")
        .insert({ registration_id: recipient.id, campaign, period_key: periodKey, status: "processing" })
        .select("id").single();
      if (error || !inserted) { skipped++; continue; }
      logId = inserted.id;
    }

    const name = escapeHtml(recipient.full_name || "Teman ABS");
    const challenge = campaign === "weekly_challenge";
    const subject = challenge ? "Weekly Challenge ABS sudah diperbarui!" : "Pengingat belajar dari Aksi Belajar Sebaya";
    const intro = challenge
      ? "Weekly Challenge terbaru sudah waktunya dikerjakan. Yuk, coba tantangan minggu ini dan ukur perkembangan belajarmu."
      : "Sedikit pengingat untuk meluangkan waktu belajar. Kamu bisa mengulang materi, berlatih soal, atau meninjau vocabulary ABS.";
    const link = siteUrl ? `<p><a href="${escapeHtml(siteUrl)}" style="display:inline-block;background:#6856c9;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none">Buka ABS Learning Space</a></p>` : "<p>Buka website Aksi Belajar Sebaya untuk melanjutkan kegiatan belajarmu.</p>";
    const unsubscribeUrl = `${supabaseUrl}/functions/v1/abs-email-reminders?unsubscribe=${encodeURIComponent(recipient.email_reminders_unsubscribe_token || "")}`;
    const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#29243a;line-height:1.6"><main style="max-width:600px;margin:auto;padding:24px"><h2 style="color:#6856c9">Aksi Belajar Sebaya</h2><p>Halo ${name}!</p><p>${intro}</p>${link}<p>Belajar sedikit demi sedikit tetap berarti. Semangat!</p><hr><p style="font-size:12px;color:#777">Kamu menerima email ini karena menyetujui pengingat email ABS saat mendaftar. <a href="${unsubscribeUrl}">Berhenti menerima email</a>.</p></main></body></html>`;
    const textBody = `Halo ${recipient.full_name || "Teman ABS"}!\n\n${intro}\n\n${siteUrl ? "Buka: " + siteUrl : "Buka website Aksi Belajar Sebaya."}\n\nUntuk berhenti menerima email: ${unsubscribeUrl}`;

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [email], subject, html, text: textBody }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        await supabase.from("abs_email_delivery_log").update({
          status: "failed", error_message: String(result.message || result.name || "Resend request failed").slice(0, 500),
        }).eq("id", logId);
        failed++;
      } else {
        await supabase.from("abs_email_delivery_log").update({
          status: "sent", resend_email_id: result.id || null, sent_at: new Date().toISOString(), error_message: null,
        }).eq("id", logId);
        sent++;
      }
    } catch (error) {
      await supabase.from("abs_email_delivery_log").update({
        status: "failed", error_message: String(error).slice(0, 500),
      }).eq("id", logId);
      failed++;
    }
  }
  return json({ campaign, period_key: periodKey, sent, skipped, failed, recipients: recipients?.length || 0 });
});
