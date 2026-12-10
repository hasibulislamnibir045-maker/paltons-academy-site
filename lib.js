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
    const social = [["facebook", "Facebook"], ["youtube", "YouTube"]].filter(([k]) => url(s[k])).map(([k, n]) => `<a href="${esc(s[k])}" target="_blank" rel="noopener">${n}</a>`).join("");
    f.innerHTML = `<div class="wrap fgrid"><div><b>${esc(s.academy_name || "পল্টন’স একাডেমি")}</b><p>পরিচালনায়: পল্টন’স জব কেয়ার ও এবিসি নার্সিং কোচিং</p><p class="social">${social}</p></div>
<div><h4>কোর্সসমূহ</h4><a href="wing.html?w=job">জব প্রস্তুতি</a><a href="wing.html?w=university">বিশ্ববিদ্যালয়</a><a href="wing.html?w=nursing">নার্সিং</a><a href="exambatch.html">এক্সাম ব্যাচ</a><a href="modeltest.html">মডেল টেস্ট</a><a href="written.html">লিখিত ব্যাচ</a><a href="courses.html">সব কোর্স</a></div>
<div><h4>সহায়তা</h4><a href="login.html">লগইন</a><a href="dashboard.html">আমার প্রোফাইল</a></div>
<div><h4>যোগাযোগ</h4>${[s.phone && "📞 " + esc(s.phone), s.contact_email && "✉️ " + esc(s.contact_email), s.address && "📍 " + esc(s.address)].filter(Boolean).map((x) => `<p>${x}</p>`).join("") || "<p>শীঘ্রই যোগ হবে</p>"}</div></div>`
      + (wa ? `<a class="fab" href="https://wa.me/${wa.startsWith("88") ? wa : "88" + wa}" target="_blank" rel="noopener" aria-label="WhatsApp">চ্যাট</a>` : "");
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
