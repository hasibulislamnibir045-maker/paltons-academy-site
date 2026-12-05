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
const empty = (t, extra = "") => `<div class="empty"><p>${t}</p>${extra}</div>`;
const fee = (c) => Number(c.discount_price ?? c.price ?? 0);
const priceHtml = (c) => fee(c) <= 0 ? "<b>ফ্রি</b>" : `<span>${c.discount_price != null && c.discount_price < c.price ? `<s>৳${bn(c.price)}</s> ` : ""}<b>৳${bn(fee(c))}</b></span>`;
function courseCard(c, badge, foot) {
  const w = c.wings?.name || "";
  return `<a class="course" href="course.html?id=${c.id}"><div class="thumb ${w.startsWith("Nurs") ? "nu" : ""}">${url(c.thumbnail_url) ? `<img src="${esc(c.thumbnail_url)}" alt="" loading="lazy">` : `<span>${esc((c.title || "?")[0])}</span>`}${badge || ""}</div>
<div class="cb">${w ? `<small class="tag">${esc(w)}</small>` : ""}<h3>${esc(c.title)}</h3>${c.short_description ? `<p>${esc(c.short_description)}</p>` : ""}<div class="meta">${foot || `<span>${esc(c.duration)}</span>${priceHtml(c)}`}</div></div></a>`;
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
<nav id="nav"><a href="index.html">হোম</a><div class="drop"><a href="courses.html" aria-haspopup="true">কোর্সসমূহ ▾</a><div><a href="wing.html?w=job">💼 জব উইং<small>BCS, প্রাইমারি, NTRCA, ব্যাংক</small></a><a href="wing.html?w=nursing">🩺 নার্সিং উইং<small>BSc, ডিপ্লোমা, মিডওয়াইফারি</small></a><a href="courses.html">📚 সব কোর্স দেখুন</a></div></div>
<a href="dashboard.html#exams">পরীক্ষা</a><a href="index.html#routine">ক্যালেন্ডার</a><a href="apply.html">ভর্তি আবেদন</a><a href="#contact">যোগাযোগ</a><a class="btn sm" id="authLink" href="login.html">লগইন</a></nav></div>`;
  $("#burger").onclick = () => $("#burger").setAttribute("aria-expanded", $("#nav").classList.toggle("open"));
  $("#nav").onclick = (e) => { if (e.target.closest("a")) $("#nav").classList.remove("open"); };
  // কোন মেনুতে আছেন তা রঙ ও বোল্ড দিয়ে দেখানো
  const mark = (picked) => {
    const page = location.pathname.split("/").pop() || "index.html";
    const links = $$("#nav a:not(.btn)");
    let on = picked;
    if (!on) {
      const find = (h) => links.find((x) => x.getAttribute("href") === h);
      on = find(page + location.search + location.hash) || find(page + location.hash) || find(location.hash) || find(page + location.search) || find(page)
        || (["course.html", "wing.html"].includes(page) ? find("courses.html") : page === "exam.html" ? find("dashboard.html#exams") : null);
    }
    links.forEach((x) => x.classList.toggle("on", x === on));
    $(".drop > a").classList.toggle("on", !!on?.closest(".drop"));
  };
  mark();
  addEventListener("hashchange", () => mark());
  addEventListener("pageshow", () => mark());
  $("#nav").addEventListener("click", (e) => { const x = e.target.closest("a:not(.btn)"); if (x) mark(x); });
  $("footer#contact")?.addEventListener("click", (e) => { if (e.target.closest("a")) setTimeout(mark); });
  sb.auth.getSession().then(({ data }) => { if (data.session) { $("#authLink").textContent = "আমার প্রোফাইল"; $("#authLink").href = "dashboard.html"; } });
  const f = $("footer#contact"); if (!f) return;
  settings().then((s) => {
    const wa = String(s.whatsapp || "").replace(/\D/g, "");
    const social = [["facebook", "Facebook"], ["youtube", "YouTube"]].filter(([k]) => url(s[k])).map(([k, n]) => `<a href="${esc(s[k])}" target="_blank" rel="noopener">${n}</a>`).join("");
    f.innerHTML = `<div class="wrap fgrid"><div><b>${esc(s.academy_name || "পল্টন’স একাডেমি")}</b><p>পরিচালনায়: পল্টন’স জব কেয়ার ও এবিসি নার্সিং কোচিং</p><p class="social">${social}</p></div>
<div><h4>কোর্সসমূহ</h4><a href="wing.html?w=job">জব উইং</a><a href="wing.html?w=nursing">নার্সিং উইং</a><a href="courses.html">সব কোর্স</a></div>
<div><h4>সহায়তা</h4><a href="apply.html">ভর্তি আবেদন</a><a href="login.html">লগইন</a><a href="dashboard.html">আমার প্রোফাইল</a></div>
<div><h4>যোগাযোগ</h4>${[s.phone && "📞 " + esc(s.phone), s.contact_email && "✉️ " + esc(s.contact_email), s.address && "📍 " + esc(s.address)].filter(Boolean).map((x) => `<p>${x}</p>`).join("") || "<p>শীঘ্রই যোগ হবে</p>"}</div></div>`
      + (wa ? `<a class="fab" href="https://wa.me/${wa.startsWith("88") ? wa : "88" + wa}" target="_blank" rel="noopener" aria-label="WhatsApp">চ্যাট</a>` : "");
  });
})();

// ক্লিক ফিডব্যাক: ঢেউ, হালকা ভাইব্রেশন, আর পেজ বদলানোর সময় উপরে লোডিং দাগ (সব পেজে)
(function feedback() {
  const HIT = "a[href], button, summary, label.ck, input[type=checkbox], input[type=radio], select";
  addEventListener("touchstart", () => {}, { passive: true }); // iPhone-এ :active চালু রাখতে
  const stop = () => $$(".loadbar").forEach((b) => b.remove());
  addEventListener("pageshow", stop); // ব্যাক বাটনে ফিরলে দাগ সরাও
  document.addEventListener("click", (e) => {
    const el = e.target.closest(HIT);
    if (!el || el.disabled) return;
    const box = el.getBoundingClientRect();
    const dot = document.createElement("span");
    dot.className = "tap";
    dot.style.left = (e.clientX || box.left + box.width / 2) + "px"; // কিবোর্ডে চাপলে মাঝখানে
    dot.style.top = (e.clientY || box.top + box.height / 2) + "px";
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 550);
    if (navigator.vibrate && matchMedia("(pointer:coarse)").matches) navigator.vibrate(12);
    if (el.tagName !== "A" || el.target === "_blank" || el.hasAttribute("download") || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const to = new URL(el.href, location.href);
    if (to.origin !== location.origin || (to.pathname === location.pathname && to.search === location.search)) return;
    stop();
    const bar = document.createElement("div");
    bar.className = "loadbar";
    document.body.appendChild(bar);
    setTimeout(stop, 8000);
  }, true);
})();
