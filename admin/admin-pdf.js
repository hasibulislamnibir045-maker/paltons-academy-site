// PDF ডাউনলোড সাবস্ক্রিপশন: প্ল্যান/মূল্য, অনুরোধ অনুমোদন, সক্রিয় সাবস্ক্রাইবার, হাতে দেওয়া
let pdfTab = "plans";
(function () {
  if (document.getElementById("pdfs-css")) return;
  const s = document.createElement("style"); s.id = "pdfs-css";
  s.textContent = `.adm .pdfs-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 14px}.adm .pdfs-tabs button{border:1.5px solid #e0e7ff;background:#fff;border-radius:99px;padding:7px 16px;font:inherit;font-weight:700;cursor:pointer;color:#4338ca}
.adm .pdfs-tabs button.on{background:#4f46e5;color:#fff;border-color:#4f46e5}.adm .pdfs-tabs b{background:#ef4444;color:#fff;border-radius:99px;font-size:12px;padding:0 7px;margin-left:5px}
.adm .pdfs-rq{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:center}.adm .pdfs-rq .meta{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.adm .pdfs-find{display:flex;gap:8px;flex-wrap:wrap}.adm .pdfs-find input{flex:1;min-width:200px}
@media(max-width:640px){.adm .pdfs-rq{grid-template-columns:1fr}}`;
  document.head.appendChild(s);
})();

const pdfDate = (d) => (d ? new Date(d).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" }) : "—");
const pdfLeft = (d) => (d ? Math.ceil((new Date(d) - Date.now()) / 864e5) : null);

V.pdfsubs = async () => {
  const t = ++turn;
  try {
    const [plans, subs] = await Promise.all([q(sb.from("pdf_plans").select("*").order("sort_order").order("price")), q(sb.from("pdf_subscriptions").select("*").order("created_at", { ascending: false }).limit(500))]);
    if (t !== turn) return;
    const ids = [...new Set(subs.map((x) => x.user_id))];
    const people = ids.length ? await q(sb.from("profiles").select("id,full_name,email,phone").in("id", ids.slice(0, 300))) : [];
    if (t !== turn) return;
    const pm = Object.fromEntries(people.map((p) => [p.id, p]));
    const now = Date.now(), pend = subs.filter((x) => x.status === "pending"), act = subs.filter((x) => x.status === "active" && (!x.expires_at || new Date(x.expires_at) > now));
    const who = (x) => { const u = pm[x.user_id] || {}; return `<b>${esc(u.full_name || u.email || "—")}</b><small>${esc([u.phone, u.email].filter(Boolean).join(" · "))}</small>`; };
    pane().innerHTML = `<h1>💳 PDF সাবস্ক্রিপশন</h1><p class="sub">এখানে প্ল্যান ও মূল্য ঠিক করুন। শিক্ষার্থী PDF ডাউনলোডের জন্য অনুরোধ পাঠালে অনুমোদন দিলেই ওই অ্যাকাউন্ট PDF নামাতে পারবে। পড়া ও অনুশীলন সবসময় ফ্রি।</p>
<div class="pdfs-tabs"><button data-t="plans" class="${pdfTab === "plans" ? "on" : ""}">💰 প্ল্যান/মূল্য</button><button data-t="req" class="${pdfTab === "req" ? "on" : ""}">📥 অনুরোধ${pend.length ? `<b>${bn(pend.length)}</b>` : ""}</button><button data-t="act" class="${pdfTab === "act" ? "on" : ""}">✅ সক্রিয় (${bn(act.length)})</button><button data-t="give" class="${pdfTab === "give" ? "on" : ""}">🎁 হাতে দিন</button></div><div id="tab"></div>`;
    pane().querySelector(".pdfs-tabs").onclick = (e) => { const b = e.target.closest("[data-t]"); if (b) { pdfTab = b.dataset.t; V.pdfsubs(); } };
    const tab = $("#tab");

    if (pdfTab === "plans") {
      const F = [["name", "প্ল্যানের নাম * (যেমন: মাসিক, ৩ মাস, সারাজীবন)"], ["price", "মূল্য (৳) — ০ দিলে ফ্রি", "number"], ["duration_days", "মেয়াদ (দিন)", "number"], ["sort_order", "ক্রম", "number"], ["note", "বিবরণ (ঐচ্ছিক)", "area"], ["is_active", "চালু (শিক্ষার্থীরা দেখবে)", "check"]];
      let cur = null;
      tab.innerHTML = `<form class="card" id="pf"></form><div id="pl"></div>`;
      const form = (r) => { cur = r || null; $("#pf").innerHTML = `<h3>${r ? "প্ল্যান সম্পাদনা" : "নতুন প্ল্যান"}</h3><div class="fields">${F.map((f) => field(f, r ? r[f[0]] : f[0] === "is_active" ? true : f[0] === "duration_days" ? 30 : "")).join("")}</div><div class="row-btns" style="margin-top:14px"><button class="btn">${r ? "আপডেট" : "যোগ করুন"}</button>${r ? '<button type="button" class="btn g" id="cx">বাতিল</button>' : ""}</div>`; if (r) $("#cx").onclick = () => form(); };
      form();
      $("#pf").onsubmit = async (e) => {
        e.preventDefault(); const o = readFields(F); if (!o.name) return toast("প্ল্যানের নাম দিন", true);
        Object.assign(o, { price: o.price ?? 0, duration_days: Math.max(1, Math.round(o.duration_days || 30)), sort_order: o.sort_order ?? 0 });
        await q(cur ? sb.from("pdf_plans").update(o).eq("id", cur.id) : sb.from("pdf_plans").insert(o)); toast("প্ল্যান সেভ হয়েছে"); V.pdfsubs();
      };
      $("#pl").innerHTML = plans.length ? plans.map((r) => `<div class="item"><span><b>${esc(r.name)}</b> ${r.is_active ? "" : '<span class="chip wait">বন্ধ</span>'}<small>${r.price > 0 ? "৳" + bn(r.price) : "ফ্রি"} · ${bn(r.duration_days)} দিন${r.note ? " · " + esc(r.note) : ""}</small></span><div class="acts"><button class="btn g sm" data-a="flag" data-id="${r.id}">${r.is_active ? "বন্ধ করুন" : "চালু করুন"}</button><button class="btn g sm" data-a="edit" data-id="${r.id}">এডিট</button><button class="btn d sm" data-a="del" data-id="${r.id}">মুছুন</button></div></div>`).join("") : empty("এখনো কোনো প্ল্যান নেই। উপরে প্রথম প্ল্যানটি যোগ করুন (যেমন: মাসিক ৳১০০)।");
      $("#pl").onclick = async (e) => {
        const b = e.target.closest("[data-a]"); if (!b) return; const r = plans.find((x) => x.id === b.dataset.id), a = b.dataset.a;
        if (a === "edit") { form(r); return $("#pf").scrollIntoView(); }
        if (a === "del") { if (!confirm(`"${r.name}" প্ল্যান মুছবেন? (আগের সাবস্ক্রিপশন থেকে যাবে)`)) return; await q(sb.from("pdf_plans").delete().eq("id", r.id)); }
        if (a === "flag") await q(sb.from("pdf_plans").update({ is_active: !r.is_active }).eq("id", r.id));
        V.pdfsubs();
      };
    }

    if (pdfTab === "req") {
      tab.innerHTML = pend.length ? pend.map((x) => `<div class="item"><div class="pdfs-rq" style="width:100%"><span>${who(x)}<span class="meta"><span class="chip wait">${esc(x.plan_name || "প্ল্যান")} · ৳${bn(x.amount)}</span>${x.trx_id ? `<span class="chip">TrxID: ${esc(x.trx_id)}</span>` : ""}${x.pay_phone ? `<span class="chip">bKash: ${esc(x.pay_phone)}</span>` : ""}<span class="chip">${pdfDate(x.created_at)}</span></span></span><div class="acts"><button class="btn sm" data-a="ok" data-id="${x.id}">অনুমোদন ✓</button><button class="btn d sm" data-a="no" data-id="${x.id}">বাতিল ✗</button></div></div></div>`).join("") : empty("কোনো অপেক্ষমাণ অনুরোধ নেই।");
      tab.onclick = async (e) => {
        const b = e.target.closest("[data-a]"); if (!b) return;
        const { error } = await sb.rpc(b.dataset.a === "ok" ? "approve_pdf_subscription" : "reject_pdf_subscription", { p_id: b.dataset.id });
        if (error) return toast(error.message, true); toast(b.dataset.a === "ok" ? "অনুমোদন হয়েছে — এখন থেকে PDF নামাতে পারবে" : "বাতিল হয়েছে"); V.pdfsubs();
      };
    }

    if (pdfTab === "act") {
      tab.innerHTML = act.length ? act.map((x) => { const l = pdfLeft(x.expires_at); return `<div class="item"><span>${who(x)}<small>${esc(x.plan_name || "প্ল্যান")} · মেয়াদ ${pdfDate(x.expires_at)}${l !== null ? ` (${l > 0 ? bn(l) + " দিন বাকি" : "আজ শেষ"})` : ""}</small></span><div class="acts">${plans.filter((p) => p.is_active).slice(0, 3).map((p) => `<button class="btn g sm" data-a="ext" data-id="${x.id}" data-p="${p.id}">+${esc(p.name)}</button>`).join("")}<button class="btn d sm" data-a="rev" data-id="${x.id}">বাতিল করুন</button></div></div>`; }).join("") : empty("এখন কোনো সক্রিয় সাবস্ক্রাইবার নেই।");
      tab.onclick = async (e) => {
        const b = e.target.closest("[data-a]"); if (!b) return; const x = act.find((r) => r.id === b.dataset.id);
        if (b.dataset.a === "rev") { if (!confirm("এই অ্যাকাউন্টের PDF সাবস্ক্রিপশন এখনই বাতিল করবেন?")) return; await q(sb.from("pdf_subscriptions").update({ status: "expired", expires_at: new Date().toISOString() }).eq("id", x.id)); }
        if (b.dataset.a === "ext") { const p = plans.find((r) => r.id === b.dataset.p); const base = Math.max(Date.now(), x.expires_at ? +new Date(x.expires_at) : 0); await q(sb.from("pdf_subscriptions").update({ expires_at: new Date(base + p.duration_days * 864e5).toISOString() }).eq("id", x.id)); toast(`${bn(p.duration_days)} দিন বাড়ানো হয়েছে`); }
        V.pdfsubs();
      };
    }

    if (pdfTab === "give") {
      tab.innerHTML = `<div class="card"><h3>ইউজারকে সরাসরি সাবস্ক্রিপশন দিন</h3><p class="mute">অফলাইনে টাকা নিলে বা স্কলারশিপ দিতে চাইলে এখান থেকে সঙ্গে সঙ্গে চালু করুন।</p><div class="pdfs-find"><input id="sq" placeholder="নাম / ইমেইল / মোবাইল দিয়ে খুঁজুন"><button class="btn" id="sgo">খুঁজুন</button></div><div id="sr" style="margin-top:12px"></div></div>`;
      const go = async () => {
        const s = $("#sq").value.trim().replace(/[%,()]/g, ""); if (s.length < 2) return toast("কমপক্ষে ২ অক্ষর লিখুন", true);
        const rows = await q(sb.from("profiles").select("id,full_name,email,phone").or(`full_name.ilike.%${s}%,email.ilike.%${s}%,phone.ilike.%${s}%`).limit(15));
        const opts = plans.filter((p) => p.is_active).map((p) => `<option value="${p.id}">${esc(p.name)} — ${p.price > 0 ? "৳" + bn(p.price) : "ফ্রি"} / ${bn(p.duration_days)} দিন</option>`).join("");
        $("#sr").innerHTML = rows.length ? (opts ? rows.map((u) => `<div class="item"><span><b>${esc(u.full_name || u.email || "—")}</b><small>${esc([u.phone, u.email].filter(Boolean).join(" · "))}</small></span><div class="acts"><select class="gp">${opts}</select><button class="btn sm" data-u="${u.id}">চালু করুন</button></div></div>`).join("") : empty("আগে একটি প্ল্যান বানান।")) : empty("কাউকে পাওয়া যায়নি।");
      };
      $("#sgo").onclick = go; $("#sq").onkeydown = (e) => { if (e.key === "Enter") go(); };
      $("#sr").onclick = async (e) => {
        const b = e.target.closest("[data-u]"); if (!b) return; const pid = b.closest(".item").querySelector(".gp").value, p = plans.find((x) => x.id === pid);
        const ins = await q(sb.from("pdf_subscriptions").insert({ user_id: b.dataset.u, plan_id: p.id, plan_name: p.name, amount: p.price, status: "pending" }).select("id"));
        const { error } = await sb.rpc("approve_pdf_subscription", { p_id: ins[0].id });
        if (error) return toast(error.message, true); toast("সাবস্ক্রিপশন চালু হয়েছে"); pdfTab = "act"; V.pdfsubs();
      };
    }
  } catch (e) { if (t === turn) pane().innerHTML = `<h1>💳 PDF সাবস্ক্রিপশন</h1><div class="card"><p>লোড করা যায়নি: ${esc(e.message || e)}</p><p class="mute">Supabase SQL Editor-এ <b>update-17.sql</b> একবার চালান।</p></div>`; }
};
