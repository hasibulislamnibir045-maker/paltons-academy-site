// সব পাবলিক পেজের যৌথ হেল্পার, হেডার ও ফুটার
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const bn = (n) => Number(n || 0).toLocaleString("bn-BD");
const day = (d) => d ? new Date(d).toLocaleString("bn-BD", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
const url = (u) => /^https?:\/\//i.test(u || "") ? u : "";
const param = (k) => new URLSearchParams(location.search).get(k);
const ADMIN = ["admin", "super_admin"];
const LETTER = ["ক", "খ", "গ", "ঘ", "ঙ"];
const STATUS = { active: ["চালু", "ok"], pending: ["যাচাই চলছে", "wait"], rejected: ["বাতিল", "bad"], expired: ["মেয়াদ শেষ", "bad"], cancelled: ["বাতিল", "bad"], approved: ["অনুমোদিত", "ok"] };
const chip = (s) => `<span class="chip ${STATUS[s]?.[1] || ""}">${STATUS[s]?.[0] || esc(s)}</span>`;
const embed = (u) => {
  const y = (String(u || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/) || [])[1];
  if (y) return "https://www.youtube-nocookie.com/embed/" + y + "?rel=0";
  const d = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/.exec(u || "");
  return d ? "https://drive.google.com/file/d/" + d[1] + "/preview" : "";
};
function toast(m, bad) {
  const t = document.createElement("div"); t.className = "toast" + (bad ? " bad" : ""); t.setAttribute("role", "status"); t.textContent = m;
  document.body.appendChild(t); setTimeout(() => t.remove(), 3600);
}
// ভুল লিংকের ছবি ভাঙা আইকন না দেখিয়ে লুকিয়ে যায়
addEventListener("error", (e) => { if (e.target.tagName === "IMG") e.target.hidden = true; }, true);
const empty = (t, extra = "") => `<div class="empty"><p>${t}</p>${extra}</div>`;
const fee = (c) => Number(c.discount_price ?? c.price ?? 0);
const priceHtml = (c) => fee(c) <= 0 ? "<b>ফ্রি</b>" : `<span>${c.discount_price != null && c.discount_price < c.price ? `<s>৳${bn(c.price)}</s> ` : ""}<b>৳${bn(fee(c))}</b></span>`;
function courseCard(c, badge, foot) {
  const w = c.wings?.name || "";
  return `<a class="course" href="course.html?id=${c.id}"><div class="thumb ${w.startsWith("Nurs") ? "nu" : w.startsWith("Univ") ? "un" : ""}">${url(c.thumbnail_url) ? `<img src="${esc(c.thumbnail_url)}" alt="" loading="lazy">` : `<span>${esc((c.title || "?")[0])}</span>`}${badge || ""}</div>
<div class="cb">${w ? `<small class="tag">${esc(w)}</small>` : ""}<h3>${esc(c.title)}</h3>${c.short_description ? `<p>${esc(c.short_description)}</p>` : ""}<div class="meta">${foot || `<span>${esc(c.duration)}</span>${priceHtml(c)}`}</div></div></a>`;
}
// সুপাবেসের লাইভ আপডেট: টেবিল বদলালে fn চলে (একটু দেরি করে একবার)
function live(tables, fn) {
  try {
    const ch = sb.channel("live-" + Math.random().toString(36).slice(2)); let t;
    tables.forEach((tb) => ch.on("postgres_changes", { event: "*", schema: "public", table: tb }, () => { clearTimeout(t); t = setTimeout(fn, 600); }));
    ch.subscribe();
    const off = () => { clearTimeout(t); try { sb.removeChannel(ch); } catch (e) { /* চুপচাপ */ } };
    (window.__leave = window.__leave || []).push(off); return off;
  } catch (e) { return () => {}; }
}
async function settings() {
  const { data } = await sb.from("site_settings").select("key,value");
  return Object.fromEntries((data || []).map((r) => [r.key, r.value]));
}
async function me() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { data } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
  return { user: session.user, profile: data || {} };
}
const toLogin = () => location.replace("login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search + location.hash));

// সব পাবলিক পেজের হেডার ও ফুটার
(function chrome() {
  const h = $("#hdr"); if (!h) return;
  h.innerHTML = `<div class="wrap bar"><a class="logo" href="index.html"><i>প</i>পল্টন’স <span>একাডেমি</span></a><button class="burger" id="burger" aria-label="মেনু" aria-expanded="false">☰</button>
<nav id="nav"><a href="index.html">হোম</a><div class="drop"><b>কোর্স ▾</b><div><a href="wing.html?w=job">💼 জব প্রস্তুতি<small>BCS · প্রাইমারি · ব্যাংক</small></a><a href="wing.html?w=university">🎓 বিশ্ববিদ্যালয়<small>ক · খ · গ · গুচ্ছ</small></a><a href="wing.html?w=nursing">🩺 নার্সিং<small>BSc · ডিপ্লোমা · মিডওয়াইফারি</small></a><a href="exambatch.html">🗓️ এক্সাম ব্যাচ<small>নিয়মিত পরীক্ষা</small></a><a href="modeltest.html">📝 মডেল টেস্ট<small>পরীক্ষা দিন</small></a><a href="written.html">✍️ লিখিত ব্যাচ<small>Written ব্যাচ ও কোর্স</small></a><a href="courses.html">📚 সব কোর্স<small>সবগুলো এক জায়গায়</small></a></div></div><a href="qbank.html">প্রশ্নব্যাংক</a><a href="books.html">বই</a><a href="#contact">যোগাযোগ</a><a class="prof" id="authLink" href="login.html" aria-label="লগইন / প্রোফাইল" title="লগইন / প্রোফাইল"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg></a></nav></div>`;
  $("#burger").onclick = () => $("#burger").setAttribute("aria-expanded", $("#nav").classList.toggle("open"));
  $("#nav").onclick = (e) => {
    const d = e.target.closest(".drop");
    if (d && e.target.closest("b")) { e.preventDefault(); d.classList.toggle("open"); return; } // মোবাইলে "কোর্স ▾" চাপলে খোলে-বন্ধ হয়
    if (e.target.closest("a")) { $$(".drop.open").forEach((x) => x.classList.remove("open")); $("#nav").classList.remove("open"); }
  };
  // কোন মেনুতে আছেন তা শুধু রঙ দিয়ে দেখানো (শুধু টপ-লেভেল লিংকে)
  const mark = (picked) => {
    const page = location.pathname.split("/").pop() || "index.html";
    const links = $$("#nav>a:not(.prof):not(.drop)");
    let on = picked;
    // উইং/মডেল টেস্ট/লিখিত/কোর্স পেজে থাকলে "কোর্স ▾" সক্রিয় দেখাবে
    if (!on && /^wing|modeltest|written|courses\.html|exambatch/.test(page)) on = links[0];
    if (!on) {
      const find = (h) => links.find((x) => x.getAttribute("href") === h);
      on = find(page + location.search + location.hash) || find(page + location.hash) || find(location.hash) || find(page + location.search) || find(page)
        || null;
    }
    links.forEach((x) => x.classList.toggle("on", x === on));
  };
  mark();
  addEventListener("hashchange", () => mark());
  addEventListener("pageshow", () => mark());
  $("#nav").addEventListener("click", (e) => { const x = e.target.closest("#nav>a:not(.prof):not(.drop)"); if (x) mark(x); });
  window.markMenu = () => { mark(); $("#nav").classList.remove("open"); $("#burger").setAttribute("aria-expanded", "false"); };
  sb.auth.getSession().then(async ({ data }) => {
    if (!data.session) return;
    const p = $("#authLink"); p.href = "dashboard.html"; p.classList.add("in");
    const { data: pr } = await sb.from("profiles").select("avatar_url,full_name").eq("id", data.session.user.id).maybeSingle();
    const name = pr?.full_name || data.session.user.email || "?";
    p.title = name; p.setAttribute("aria-label", "আমার ড্যাশবোর্ড");
    p.innerHTML = url(pr?.avatar_url) ? `<img src="${esc(pr.avatar_url)}" alt="">` : `<b>${esc(name[0].toUpperCase())}</b>`;
  });
  let f = $("footer#contact");
  if (!f) { f = document.createElement("footer"); f.id = "contact"; f.hidden = true; $("body > script").before(f); }
  settings().then((s) => {
    const wa = String(s.whatsapp || "").replace(/\D/g, "");
    const nm = esc(s.academy_name || "পল্টন’স একাডেমি");
    const IC = { facebook: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.9.4-1.7 1.8-1.7h1.6V3.8s-1.4-.3-2.8-.3c-2.8 0-4.5 1.7-4.5 4.7v2.3H6.7v3.3h2.9V22z"/></svg>', youtube: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.7 2 12 2 12s0 3.3.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.7 19 12 19 12 19s6.3 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.5.4-4.8.4-4.8s0-3.3-.4-4.8ZM10 15V9l5.2 3z"/></svg>', whatsapp: '<svg viewBox="0 0 32 32" width="20" height="20" fill="currentColor"><path d="M16 3C8.8 3 3 8.8 3 16c0 2.5.7 4.9 2 6.9L3 29l6.3-2a13 13 0 0 0 6.7 1.9C23.2 29 29 23.2 29 16S23.2 3 16 3Zm5.9 15.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.8-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.7s1.2 3.1 1.3 3.3c.2.2 2.3 3.5 5.5 4.9.8.3 1.4.5 1.8.7.8.2 1.5.2 2 .1.6-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5-.1-.1-.3-.2-.6-.4Z"/></svg>' };
    const waUrl = wa ? `https://wa.me/${wa.startsWith("88") ? wa : "88" + wa}` : "";
    const social = [["facebook", s.facebook, "Facebook"], ["youtube", s.youtube, "YouTube"], ["whatsapp", waUrl, "WhatsApp"]].filter(([, u]) => url(u)).map(([k, u, n]) => `<a class="so so-${k}" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${n}" title="${n}">${IC[k]}</a>`).join("");
    const ct = [["📞", s.phone, s.phone && "tel:" + String(s.phone).replace(/[^\d+]/g, "")], ["✉️", s.contact_email, s.contact_email && "mailto:" + s.contact_email], ["📍", s.address, ""]].filter((x) => x[1]).map(([i, t, h]) => `<${h ? `a href="${esc(h)}"` : "div"} class="ct"><i>${i}</i><span>${esc(t)}</span></${h ? "a" : "div"}>`).join("") || '<div class="ct"><i>📞</i><span>শীঘ্রই যোগ হবে</span></div>';
    f.className = "ft2";
    f.innerHTML = `<svg class="ft-wave" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70V30C240 0 480 60 720 35s480-35 720-5v40z" fill="#fff"/></svg><div class="ft-stripe"></div>
<div class="wrap fgrid"><div class="fbrand"><a class="flogo" href="index.html"><i>প</i><span>${nm}</span></a><p>বিশ্ববিদ্যালয়, নার্সিং ও জব প্রস্তুতির বিশ্বস্ত অনলাইন প্ল্যাটফর্ম।<br>পরিচালনায়: পল্টন’স জব কেয়ার ও এবিসি নার্সিং কোচিং</p>
<div class="fchips"><a href="wing.html?w=job" style="--c:#2563eb">💼 জব</a><a href="wing.html?w=university" style="--c:#7c3aed">🎓 ভার্সিটি</a><a href="wing.html?w=nursing" style="--c:#059669">🩺 নার্সিং</a></div><div class="social">${social}</div></div>
<div><h4>কোর্সসমূহ</h4><a href="wing.html?w=job">জব প্রস্তুতি</a><a href="wing.html?w=university">বিশ্ববিদ্যালয়</a><a href="wing.html?w=nursing">নার্সিং</a><a href="exambatch.html">এক্সাম ব্যাচ</a><a href="modeltest.html">মডেল টেস্ট</a><a href="written.html">লিখিত ব্যাচ</a><a href="courses.html">সব কোর্স</a></div>
<div><h4>দ্রুত লিংক</h4><a href="qbank.html">প্রশ্নব্যাংক</a><a href="books.html">বই</a><a href="login.html">লগইন</a><a href="dashboard.html">আমার প্রোফাইল</a></div>
<div><h4>যোগাযোগ</h4>${ct}</div></div>`
      + `<div class="devby"><div class="wrap"><span>© ${new Date().getFullYear()} ${esc(s.academy_name || "পল্টন’স একাডেমি")}। সর্বস্বত্ব সংরক্ষিত।</span>${devCredit()}</div></div>`
      + (wa ? `<a class="fab" href="https://wa.me/${wa.startsWith("88") ? wa : "88" + wa}" target="_blank" rel="noopener" aria-label="WhatsApp-এ চ্যাট করুন"><i class="wa-ring"></i><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path fill="#fff" d="M16.04 3C8.84 3 3 8.8 3 15.95c0 2.55.74 4.93 2.02 6.94L3 29l6.27-1.97a13 13 0 0 0 6.77 1.9C23.2 28.93 29 23.12 29 15.95 29 8.8 23.2 3 16.04 3Zm0 23.7c-2.06 0-3.98-.6-5.6-1.63l-.4-.24-3.72 1.17 1.2-3.6-.26-.42a10.6 10.6 0 0 1-1.63-5.67c0-5.88 4.82-10.66 10.75-10.66s10.76 4.78 10.76 10.66-4.83 10.39-10.7 10.39Zm5.9-7.8c-.32-.16-1.9-.93-2.2-1.04-.3-.1-.5-.16-.72.16-.22.32-.84 1.04-1.03 1.25-.19.22-.38.24-.7.08-.32-.16-1.36-.5-2.58-1.6-.95-.84-1.6-1.9-1.78-2.22-.19-.32-.02-.5.14-.66.15-.14.32-.38.48-.57.16-.19.22-.32.32-.54.11-.22.06-.4-.02-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.62c-.22 0-.56.08-.86.4-.3.32-1.13 1.1-1.13 2.68s1.16 3.1 1.32 3.32c.16.22 2.28 3.46 5.5 4.85.77.33 1.37.53 1.84.68.77.24 1.47.2 2.03.12.62-.1 1.9-.77 2.17-1.52.27-.75.27-1.4.19-1.52-.08-.13-.3-.21-.62-.37Z"/></svg><b class="wa-tip">চ্যাট করুন</b></a>` : "");
  });
})();

// অন্য পেজ থেকে #ক্যালেন্ডার ইত্যাদিতে এলে, তথ্য লোড শেষ না হওয়া পর্যন্ত ঠিক জায়গায় ধরে রাখে
function holdAnchor(el) {
  if (!el) return;
  const go = () => el.scrollIntoView({ behavior: "instant", block: "start" });
  if (!("ResizeObserver" in window)) return go();
  const watch = new ResizeObserver(go), stop = new AbortController();
  const done = () => { watch.disconnect(); stop.abort(); };
  watch.observe(document.body); go();
  ["wheel", "touchstart", "pointerdown", "keydown"].forEach((t) => addEventListener(t, done, { passive: true, signal: stop.signal })); // ব্যবহারকারী নিজে নড়ালে ছেড়ে দেয়
  setTimeout(done, 4000);
}
holdAnchor(document.getElementById(location.hash.slice(1)));

// ===== বিজ্ঞাপন ব্যানার (অফার / নতুন বই / নতুন কোর্স / নোটিশ): অ্যাডমিন → "বিজ্ঞাপন ব্যানার" থেকে চালানো যায় =====
// ব্যবহার: renderBanners("home", element) অথবা renderBanners("books", element)
async function renderBanners(placement, el) {
  if (!el) return;
  try {
    const { data, error } = await sb.from("site_banners").select("*").eq("placement", placement).eq("is_published", true).order("sort_order");
    const now = Date.now(), list = (error ? [] : data || []).filter((b) => (!b.starts_at || new Date(b.starts_at) <= now) && (!b.ends_at || new Date(b.ends_at) >= now));
    if (!list.length) { el.hidden = true; el.innerHTML = ""; return; }
    const ICON = { offer: "🔥", book: "📖", course: "🎓", notice: "📢" };
    const safe = (u) => (/^(https?:\/\/|[\w./?=&#%-]+$)/i.test(u || "") ? esc(u) : "#");
    const slide = (b) => `<a class="bn bn-${esc(b.theme || "indigo")}" href="${safe(b.link_url)}">${b.image_url ? `<img src="${esc(b.image_url)}" alt="" loading="lazy">` : `<span class="bn-ic">${ICON[b.kind] || "✨"}</span>`}<span class="bn-t">${b.badge ? `<em>${esc(b.badge)}</em>` : ""}<b>${esc(b.title)}</b>${b.subtitle ? `<small>${esc(b.subtitle)}</small>` : ""}</span>${b.button_text ? `<span class="bn-b">${esc(b.button_text)} →</span>` : ""}</a>`;
    el.hidden = false; el.className = "bns";
    el.innerHTML = `<div class="bn-track">${list.map(slide).join("")}</div>${list.length > 1 ? `<div class="bn-dots">${list.map((_, i) => `<i data-i="${i}" class="${i ? "" : "on"}"></i>`).join("")}</div>` : ""}`;
    const tr = el.querySelector(".bn-track"), dots = [...el.querySelectorAll(".bn-dots i")];
    let i = 0;
    const go = (n) => { i = (n + list.length) % list.length; tr.style.transform = `translateX(${-100 * i}%)`; dots.forEach((d, k) => d.classList.toggle("on", k === i)); };
    dots.forEach((d) => (d.onclick = () => go(+d.dataset.i)));
    if (list.length > 1) { const t = setInterval(() => { if (!document.body.contains(el)) return clearInterval(t); go(i + 1); }, 5000); }
  } catch { el.hidden = true; }
}

/* ===== PDF (প্রিন্ট → "PDF হিসেবে সেভ"): পল্টন'স একাডেমির হেডার, লোগো, ওয়াটারমার্ক ===== */
function paPrint(html) {
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0";
  document.body.appendChild(f);
  const d = f.contentWindow.document; d.open(); d.write(html); d.close();
  const go = async () => {
    try { await f.contentWindow.document.fonts.ready; } catch { /* ignore */ }
    setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }, 300);
  };
  if (d.readyState === "complete") go(); else f.onload = go;
}
const PA_CSS = `@page{size:A4;margin:12mm 11mm 14mm}*{box-sizing:border-box}html,body{margin:0}body{font-family:'SolaimanLipi','SolaimanLipi',sans-serif;color:#111827;font-size:12.5px;line-height:1.5;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hd{display:flex;align-items:center;gap:12px;border-bottom:3px solid #4338ca;padding-bottom:9px;margin-bottom:10px}.lg{width:46px;height:46px;border-radius:12px;background:linear-gradient(135deg,#4338ca,#7c3aed);color:#fff;display:grid;place-items:center;font:800 26px 'SolaimanLipi',sans-serif}
.hd .nm{font:800 22px 'SolaimanLipi',sans-serif;color:#1e1b4b;line-height:1.1}.hd .nm span{color:#ea580c}.hd small{display:block;color:#6b7280;font-size:11px}.hd .rt{margin-left:auto;text-align:right;font-size:11.5px;color:#374151}
.tt{text-align:center;margin:6px 0 10px}.tt h1{font:800 19px 'SolaimanLipi',sans-serif;margin:0;color:#1e1b4b}.tt p{margin:2px 0 0;color:#4b5563;font-size:12px}
.meta{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:6px 0 4px}.meta span{border:1px solid #c7d2fe;background:#eef2ff;color:#3730a3;border-radius:99px;padding:1px 11px;font-size:11.5px;font-weight:600}
.wm{position:fixed;left:0;right:0;top:42%;text-align:center;font:800 64px 'SolaimanLipi',sans-serif;color:#4338ca;opacity:.055;transform:rotate(-24deg);z-index:0;pointer-events:none;white-space:nowrap}
.ft{position:fixed;left:0;right:0;bottom:-9mm;text-align:center;font-size:10.5px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:3px}
.cols{column-count:2;column-gap:9mm;column-rule:1px solid #d1d5db;position:relative;z-index:1}
.q{break-inside:avoid;margin:0 0 9px}.q b.n{color:#4338ca}.q .t{font-weight:600}.q ol{list-style:none;margin:3px 0 0;padding:0 0 0 14px}.q ol li{margin:1px 0}.q ol li.ok{font-weight:700;color:#047857}.q ol li.ok::after{content:" ✓"}
.q .ex{margin:3px 0 0 14px;font-size:11px;color:#4b5563;background:#f9fafb;border-left:3px solid #a5b4fc;padding:2px 7px}
.key{break-before:page;position:relative;z-index:1}.key h2{font:800 16px 'SolaimanLipi',sans-serif;color:#1e1b4b;margin:0 0 8px;border-bottom:2px solid #4338ca;padding-bottom:4px}
.sh{column-span:all;margin:10px 0 8px;padding:5px 12px;border-radius:8px;background:#eef2ff;color:#3730a3;font-size:15px;break-after:avoid}.sh small{font-weight:400;color:#64748b;margin-left:6px}.ksh{margin:12px 0 6px;color:#3730a3}.kg{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.kg span{border:1px solid #d1d5db;border-radius:6px;padding:3px 0;text-align:center;font-size:12px}.kg b{color:#4338ca}
table.rt{width:100%;border-collapse:collapse;position:relative;z-index:1}.rt th{background:#4338ca;color:#fff;font-weight:600;text-align:left;padding:6px 8px;font-size:12px}.rt td{border-bottom:1px solid #e5e7eb;padding:5px 8px;vertical-align:top}.rt tr:nth-child(even) td{background:#f9fafb}.rt tr{break-inside:avoid}.rt .m td{background:#eef2ff;color:#3730a3;font-weight:800}`;
const paHead = (right) => `<div class="hd"><div class="lg">প</div><div><div class="nm">পল্টন’স <span>একাডেমি</span></div><small>জব প্রস্তুতি · বিশ্ববিদ্যালয় ভর্তি · নার্সিং</small></div><div class="rt">${right || ""}</div></div>`;
const paDoc = (title, body) => `<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>${esc(title)}</title><link rel="stylesheet" href="${new URL("fonts.css", document.baseURI).href}"><style>${PA_CSS}</style></head><body><div class="wm">পল্টন’স একাডেমি</div><div class="ft">পল্টন’স একাডেমি · ${esc(location.host)} · ${new Date().toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" })}</div>${body}</body></html>`;
const BN_LET = ["ক", "খ", "গ", "ঘ", "ঙ", "চ"];

// প্রশ্নপত্র PDF: paper = {title, year, session, duration_min, full_marks, negative_mark}, qs = [{question, options, answer, explanation}]
function paperPdf(paper, qs, opt = {}) {
  const withAns = !!opt.answers, fm = paper.full_marks || qs.length;
  // বিষয় ধরে সাজানো; প্রতি বিষয়ে প্রশ্ন নম্বর ১ থেকে শুরু
  const keys = [...new Set(qs.map((x) => x.subject || ""))], multi = keys.length > 1 || !!keys[0];
  const one = (x, n) => `<div class="q"><span class="t"><b class="n">${bn(n)}.</b> ${esc(x.question)}</span><ol>${(x.options || []).map((o, k) => `<li class="${withAns && k === x.answer ? "ok" : ""}">${BN_LET[k] || k + 1}) ${esc(o)}</li>`).join("")}</ol>${withAns && x.explanation ? `<div class="ex">ব্যাখ্যা: ${esc(x.explanation)}</div>` : ""}</div>`;
  const items = keys.map((k) => { const rows = qs.filter((x) => (x.subject || "") === k); return (multi ? `<h3 class="sh">${esc(k || "সাধারণ")} <small>${bn(rows.length)}টি প্রশ্ন</small></h3>` : "") + rows.map((x, i) => one(x, i + 1)).join(""); }).join("");
  const key = withAns ? `<div class="key"><h2>উত্তরমালা</h2>${keys.map((k) => { const rows = qs.filter((x) => (x.subject || "") === k); return (multi ? `<h4 class="ksh">${esc(k || "সাধারণ")}</h4>` : "") + `<div class="kg">${rows.map((x, i) => `<span>${bn(i + 1)}. <b>${BN_LET[x.answer] || x.answer + 1}</b></span>`).join("")}</div>`; }).join("")}</div>` : "";
  paPrint(paDoc(paper.title + (withAns ? " — উত্তরসহ" : ""), `${paHead(`${esc(opt.path || "")}${withAns ? "<br><b>উত্তরপত্রসহ</b>" : ""}`)}<div class="tt"><h1>${esc(paper.title)}</h1><p>${esc([paper.session, paper.year && bn(paper.year).replace(/,/g, "")].filter(Boolean).join(" · "))}</p><div class="meta"><span>মোট প্রশ্ন: ${bn(qs.length)}</span><span>পূর্ণমান: ${bn(fm)}</span><span>সময়: ${bn(paper.duration_min || 60)} মিনিট</span>${paper.negative_mark ? `<span>ভুল উত্তরে −${bn(paper.negative_mark)}</span>` : ""}</div></div><div class="cols">${items}</div>${key}`));
}

// রুটিন PDF: events = events টেবিলের সারি
function routinePdf(courseTitle, events) {
  const rows = [...events].filter((r) => r.status !== "cancelled").sort((a, b) => String(a.event_date + (a.event_time || "")).localeCompare(b.event_date + (b.event_time || "")));
  let last = "", html = "";
  rows.forEach((r) => {
    const d = new Date(r.event_date + "T00:00:00"), m = d.toLocaleDateString("bn-BD", { month: "long", year: "numeric" });
    if (m !== last) { last = m; html += `<tr class="m"><td colspan="5">${m}</td></tr>`; }
    html += `<tr><td>${d.toLocaleDateString("bn-BD", { day: "numeric", month: "short" })}<br><small>${d.toLocaleDateString("bn-BD", { weekday: "long" })}</small></td><td>${esc(r.event_time || "")}${r.end_time ? " – " + esc(r.end_time) : ""}</td><td><b>${esc(r.title)}</b>${r.subject && r.subject !== r.title ? `<br><small>${esc(r.subject)}</small>` : ""}</td><td>${esc(r.teacher || "")}</td><td>${r.kind === "exam" ? "পরীক্ষা" : r.kind === "holiday" ? "ছুটি" : r.kind === "notice" ? "নোটিশ" : r.class_type === "recorded" ? "রেকর্ডেড" : "লাইভ"}</td></tr>`;
  });
  paPrint(paDoc("রুটিন — " + courseTitle, `${paHead("ক্লাস রুটিন")}<div class="tt"><h1>${esc(courseTitle)}</h1><p>ক্লাস ও পরীক্ষার রুটিন</p></div><table class="rt"><tr><th>তারিখ</th><th>সময়</th><th>বিষয়</th><th>শিক্ষক</th><th>ধরন</th></tr>${html || '<tr><td colspan="5">এখনো কোনো রুটিন নেই</td></tr>'}</table>`));
}


// ফুটারের "Developed by" অংশ (নাম/লিংক config.js-এর DEV থেকে আসে)
function devCredit() {
  const d = typeof DEV !== "undefined" ? DEV : { name: "VERB", url: "" };
  const svg = `<svg class="vsvg" style="display:none" viewBox="0 0 40 40" width="28" height="28" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#0b0f1a"/><path d="M9 11l11 19L31 11" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 30l8-14" stroke="#f97316" stroke-width="4.5" stroke-linecap="round"/></svg>`;
  const mark = `<img class="vlogo" src="${esc(d.logo || "verb.png")}" alt="VERB" width="28" height="28" onerror="this.style.display='none';this.nextElementSibling.style.display='block'">${svg}`;
  const inner = `${mark}<span><small>Developed by</small><b>${esc(d.name)}</b></span>`;
  return d.url ? `<a class="dev" href="${esc(d.url)}" target="_blank" rel="noopener">${inner}</a>` : `<span class="dev">${inner}</span>`;
}

/* ===== PDF সাবস্ক্রিপশন গেট (update-17.sql) ===== */
let _pdfSt = null;
async function pdfStatus(force) {
  if (_pdfSt && !force) return _pdfSt;
  const u = me && me();
  if (!u) return (_pdfSt = { login: false, allowed: false });
  let r = await sb.rpc("my_pdf_status");
  if (r.error) {
    const r2 = await sb.rpc("can_download_pdf");
    if (r2.error) return (_pdfSt = { login: true, allowed: false, missing: true });
    return (_pdfSt = { login: true, allowed: !!r2.data });
  }
  const d = r.data || {};
  return (_pdfSt = { login: true, allowed: !!d.allowed, expires_at: d.expires_at, pending: !!d.pending });
}
async function pdfGate(then) {
  let st;
  try { st = await pdfStatus(true); } catch (e) { st = { login: !!(me && me()), allowed: false, missing: true }; }
  if (st.allowed) return then();
  pdfModal(st, then);
}
async function pdfModal(st, then) {
  if (!document.getElementById("pdm-css")) {
    const s = document.createElement("style"); s.id = "pdm-css";
    s.textContent = `.pdm{position:fixed;inset:0;background:rgba(10,15,30,.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px}.pdm>div{background:#fff;border-radius:16px;max-width:460px;width:100%;max-height:90vh;overflow:auto;padding:22px;position:relative;box-shadow:0 20px 60px rgba(0,0,0,.35)}.pdm h3{margin:0 0 6px;font-weight:800}.pdm .x{position:absolute;right:10px;top:8px;border:0;background:none;font-size:22px;cursor:pointer}.pdm .pl{display:flex;gap:10px;align-items:center;border:2px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin:8px 0;cursor:pointer}.pdm .pl:has(input:checked){border-color:#4f46e5;background:#eef2ff}.pdm .pl b{flex:1}.pdm input.i{width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:10px;margin:5px 0;font:inherit}.pdm .nt{background:#fff7ed;border-radius:10px;padding:10px;font-size:13px;margin:8px 0}`;
    document.head.appendChild(s);
  }
  const ov = document.createElement("div"); ov.className = "pdm";
  const close = () => { ov.remove(); document.removeEventListener("keydown", esc_); };
  const esc_ = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc_);
  ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
  const box = (h) => { ov.innerHTML = `<div><button class="x" type="button" aria-label="বন্ধ">✕</button><h3>📄 PDF ডাউনলোড সাবস্ক্রিপশন</h3>${h}</div>`; ov.querySelector(".x").onclick = close; };
  document.body.appendChild(ov);
  const next = encodeURIComponent(location.pathname.split("/").pop() + location.search);
  if (!st.login) return box(`<p>PDF ডাউনলোড করতে লগইন করে সাবস্ক্রিপশন নিতে হবে। পড়া ও অনুশীলন সবসময় ফ্রি।</p><a class="btn" href="login.html?next=${next}">লগইন করুন</a>`);
  if (st.missing) return box(`<p>সাবস্ক্রিপশন সিস্টেম এখনো চালু হয়নি। অ্যাডমিনের সাথে যোগাযোগ করুন।</p>`);
  if (st.pending) return box(`<p>⏳ আপনার অনুরোধ অনুমোদনের অপেক্ষায় আছে। অ্যাডমিন যাচাই করলেই ডাউনলোড চালু হবে।</p>`);
  box(`<p>লোড হচ্ছে…</p>`);
  const { data: plans, error } = await sb.from("pdf_plans").select("*").eq("is_active", true).order("sort_order");
  if (error) return box(`<p>সাবস্ক্রিপশন সিস্টেম এখনো চালু হয়নি।</p>`);
  if (!plans || !plans.length) return box(`<p>এখনো কোনো প্ল্যান নেই। অ্যাডমিনের সাথে যোগাযোগ করুন।</p>`);
  const S = (typeof settings === "function" ? await settings() : {}) || {};
  const list = plans.map((p, i) => `<label class="pl"><input type="radio" name="pp" value="${p.id}" ${i ? "" : "checked"}><b>${esc(p.name)}${p.note ? `<br><small style="font-weight:400">${esc(p.note)}</small>` : ""}</b><span>${p.price > 0 ? "৳" + bn(p.price) : "ফ্রি"} · ${bn(p.duration_days)} দিন</span></label>`).join("");
  box(`<p>একটি প্ল্যান বেছে নিন। পেমেন্টের পর অ্যাডমিন অনুমোদন দিলে ডাউনলোড চালু হবে।</p>${list}<div class="nt">${S.bkash_number ? `bKash নম্বরে (${esc(S.bkash_number)}) Send Money করুন।<br>` : ""}${esc(S.pdf_pay_note || "")}</div><input class="i" id="pdt" placeholder="TrxID"><input class="i" id="pdp" placeholder="যে bKash নম্বর থেকে পাঠিয়েছেন (01XXXXXXXXX)" inputmode="numeric"><button class="btn" type="button" id="pds" style="width:100%">অনুরোধ পাঠান</button>`);
  ov.querySelector("#pds").onclick = async (e) => {
    const b = e.target, plan = ov.querySelector("input[name=pp]:checked").value;
    b.disabled = true;
    const r = await sb.rpc("request_pdf_subscription", { p_plan: plan, p_trx: ov.querySelector("#pdt").value.trim().toUpperCase(), p_phone: ov.querySelector("#pdp").value.trim() });
    b.disabled = false;
    if (r.error) return toast(r.error.message, true);
    toast("অনুরোধ পাঠানো হয়েছে ✓"); _pdfSt = null; box(`<p>⏳ অনুরোধ পাঠানো হয়েছে। অ্যাডমিন অনুমোদন দিলে ডাউনলোড করতে পারবেন।</p>`);
  };
}
async function pdfStatusLine(el) {
  try { const st = await pdfStatus(); if (el && st.allowed) el.innerHTML = `✓ সাবস্ক্রাইবড${st.expires_at ? " — মেয়াদ " + bn(new Date(st.expires_at).toLocaleDateString("en-GB")) + " পর্যন্ত" : ""}`; } catch (e) {}
}

// ছবি আপলোডের আগে ছোট করা (Supabase egress বাঁচাতে): max পাশ maxSide px, WebP/JPEG, ছোট ফাইল/PDF/GIF/SVG যেমন আছে তেমন থাকে
async function paShrink(file, maxSide = 1280, quality = 0.8) {
  try {
    if (!file || !/^image\/(jpe?g|png|webp|heic|heif)$/i.test(file.type) || file.size < 120 * 1024) return file;
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    for (const type of ["image/webp", "image/jpeg"]) {
      const blob = await new Promise((r) => c.toBlob(r, type, quality));
      if (blob && blob.type === type) return blob.size < file.size ? new File([blob], file.name.replace(/\.[^.]+$/, "") + (type === "image/webp" ? ".webp" : ".jpg"), { type }) : file;
    }
  } catch (e) {}
  return file;
}
const PA_CACHE = "31536000";
