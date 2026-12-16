// হোম, উইং ও কোর্স পেজের যৌথ অংশ
const WINGS = {
  job: { name: "Job Wing", bn: "জব প্রস্তুতি", match: "Job", icon: "💼", title: "BCS থেকে গ্রেড ১১–২০, এক প্ল্যাটফর্মে সেরা প্রস্তুতি।", text: "চাকরির প্রস্তুতির জন্য কোর্স, মডেল টেস্ট আর অভিজ্ঞ শিক্ষক, সব এক জায়গায়।", items: ["BCS ও ব্যাংক", "প্রাইমারি ও NTRCA", "১১ম–২০তম গ্রেড", "মন্ত্রণালয়ের চাকরি"], feats: ["Preliminary ও Written", "Smart Practice", "Syllabus-based Preparation", "Model Test", "গুরুত্বপূর্ণ প্রশ্ন"] },
  university: { name: "University Wing", bn: "বিশ্ববিদ্যালয়", match: "Univ", icon: "🎓", title: "স্বপ্নের ক্যাম্পাসে যাওয়ার স্মার্ট রোডম্যাপ।", text: "পাবলিক বিশ্ববিদ্যালয়ে ভর্তির পূর্ণাঙ্গ ও স্মার্ট প্রস্তুতি।", items: ["ক ইউনিট (বিজ্ঞান)", "খ ইউনিট (মানবিক)", "গ ইউনিট (ব্যবসায় শিক্ষা)", "গুচ্ছ ও বিশেষায়িত"], feats: ["বিগত বছরের প্রশ্নব্যাংক অ্যানালাইসিস", "টপিকভিত্তিক লাইভ ক্লাস", "Written ও MCQ Special Care", "Live Model Test", "Performance Analysis"] },
  nursing: { name: "Nursing Wing", bn: "নার্সিং", match: "Nurs", icon: "🩺", title: "নার্সিং ভর্তি ও চাকরির প্রস্তুতি, আলাদা আলাদা পথে।", text: "নার্সিং ও মিডওয়াইফারি ভর্তি এবং নিয়োগ প্রস্তুতি।", items: ["BSc নার্সিং", "ডিপ্লোমা নার্সিং", "মিডওয়াইফারি", "সিনিয়র স্টাফ নার্স", "মিডওয়াইফ নিয়োগ"], feats: ["Admission প্রস্তুতি", "Job প্রস্তুতি (আলাদা)", "টপিকভিত্তিক প্রশ্ন", "Model Test"] },
};
const inWing = (c, k) => String(c.wings?.name || "").startsWith(WINGS[k].match);
const wingCards = (courses) => Object.entries(WINGS).map(([k, w]) => `<a class="wing ${k} rv" href="wing.html?w=${k}"><span class="wi">${w.icon}</span><h3>${w.bn}</h3><p>${w.text}</p>
<ul>${w.items.map((i) => `<li>${i}</li>`).join("")}</ul><b class="go">${courses ? bn(courses.filter((c) => inWing(c, k)).length) + "টি কোর্স · " : ""}ভেতরে যান →</b></a>`).join("");
const overview = () => sb.rpc("public_overview").then((r) => r.data || {});
const allCourses = async () => {
  const [r, o] = await Promise.all([sb.from("courses").select("id,title,short_description,duration,price,discount_price,thumbnail_url,wing_id,wings(name)").eq("status", "published").order("created_at", { ascending: false }), overview()]);
  return { data: r.data?.map((c) => ({ ...c, o: o[c.id] })), error: r.error };
};
// পরীক্ষার category/ends_at — public_overview-তে নেই, তাই আলাদা করে আনা (RLS/কলাম না থাকলে খালি মানচিত্র)
const examMeta = async () => {
  try {
    let r = await sb.from("exams").select("id,kind,category,ends_at");
    if (r.error) r = await sb.from("exams").select("id,kind");
    return Object.fromEntries((r.data || []).map((x) => [x.id, x]));
  } catch (e) { return {}; }
};
const isModel = (x, M) => ((M && M[x.id]?.category) || x.category) === "model";
const wingChips = (cur, base, counts) => `<div class="wchips">${[["", "💠 সব উইং"], ...Object.entries(WINGS).map(([k, w]) => [k, w.icon + " " + w.bn])].map(([k, l]) => `<a class="wchip ${k} ${k === cur ? "on" : ""}" href="${base}${k ? "?w=" + k : ""}">${l}${counts ? `<em>${bn(counts[k || "all"] || 0)}</em>` : ""}</a>`).join("")}</div>`;
const wingOf = (c) => Object.keys(WINGS).find((k) => inWing(c, k)) || "";
const loadErr = (msg) => `<div class="empty"><p>${msg || "লোড করা যায়নি।"}</p><button class="btn" onclick="location.reload()">↻ আবার চেষ্টা করুন</button></div>`;

const counts = (o) => o ? `<span class="counts"><span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.500l6 3.500-6 3.500z"/></svg>${bn(o.done)}${o.total ? "/" + bn(o.total) : ""} ক্লাস</span><span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>${bn(o.notes)} নোট</span><span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.500"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>${bn(o.exams.length)} পরীক্ষা</span><span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.500 3-5.500 6.500-5.500s6.500 2 6.500 5.500M16 5a3.500 3.500 0 0 1 0 7M18 14.800c2 .7 3.500 2.300 3.500 5.200"/></svg>${bn(o.students)} জন</span></span>` : "";
const card = (c) => {
  const off = c.discount_price > 0 && c.price > c.discount_price ? Math.round((1 - c.discount_price / c.price) * 100) : 0;
  return courseCard(c, `<span class="chip ${fee(c) ? "wait" : "ok"}">${!fee(c) ? "ফ্রি" : off ? bn(off) + "% ছাড়" : "পেইড"}</span>`,
    `${counts(c.o)}<span>${esc(c.duration)}</span>${priceHtml(c)}<span class="btn o sm cta">${fee(c) ? "কোর্সটি কিনুন" : "ফ্রি ভর্তি হোন"} →</span>`);
};

// স্ক্রল করলে ভেসে ওঠা
const seen = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }), { threshold: .08 }) : null;
const reveal = () => $$(".rv:not(.in)").forEach((el) => seen ? seen.observe(el) : el.classList.add("in"));

async function calendar(el, wingId) {
  const [ev, ex] = await Promise.all([sb.from("events").select("title,event_date,event_time,kind,wing_id,status").eq("is_published", true), sb.rpc("exam_schedule")]);
  const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const STATE = { changed: " (পরিবর্তিত)", cancelled: " (বাতিল)" };
  const ICON = { class: "🎬", exam: "📝", notice: "📢", holiday: "🌴" };
  const all = [
    ...(ev.data || []).map((e) => ({ d: e.event_date, t: e.title + (STATE[e.status] || ""), time: e.event_time || "", kind: e.kind, wing: e.wing_id })),
    ...(ex.data || []).map((x) => ({ d: key(new Date(x.starts_at)), t: x.title, time: new Date(x.starts_at).toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit" }), kind: "exam", wing: x.wing_id, href: "exam.html?id=" + x.id })),
  ].filter((i) => !wingId || !i.wing || i.wing === wingId).sort((a, b) => a.d.localeCompare(b.d));
  let items = all;
  const today = key(new Date());
  let month = new Date(new Date().getFullYear(), new Date().getMonth(), 1), picked = null, kind = "";
  const row = (i) => `<${i.href ? `a href="${i.href}"` : "div"} class="ev ${i.kind}"><i>${ICON[i.kind] || "📌"}</i><span><b>${esc(i.t)}</b><small>${new Date(i.d + "T00:00").toLocaleDateString("bn-BD", { weekday: "short", day: "numeric", month: "long" })} ${esc(i.time)}</small></span></${i.href ? "a" : "div"}>`;
  function draw() {
    items = all.filter((i) => !kind || i.kind === kind);
    const y = month.getFullYear(), m = month.getMonth(), lead = (month.getDay() + 1) % 7, days = new Date(y, m + 1, 0).getDate(); // সপ্তাহ শুরু শনিবার
    let cells = "<span></span>".repeat(lead);
    for (let n = 1; n <= days; n++) {
      const k = key(new Date(y, m, n)), has = items.filter((i) => i.d === k);
      const top = has.find((i) => i.kind === "exam") || has.find((i) => i.kind === "class") || has[0];
      const KC = { class: "#16a34a", exam: "#dc2626", notice: "#7c3aed", holiday: "#6b7280" }, ks = [...new Set(has.map((i) => i.kind))].filter((x) => x !== (top && top.kind));
      const ring = ks.length ? `--ring:${KC[ks[0]] || "#2563eb"}` : ""; // মূল রঙ = পরীক্ষা/ক্লাস, দ্বিতীয় ধরনের রঙ = মোটা বর্ডার
      cells += `<button class="${k === today ? "today " : ""}${k === picked ? "pick " : ""}${top ? "has " + top.kind : ""}${ring ? " multi" : ""}" ${ring ? `style="${ring}"` : ""} data-d="${k}" aria-label="${k}${has.length ? ", " + has.length + " টি আয়োজন" : ""}">${bn(n)}${has.length > 1 ? `<u>${bn(has.length)}</u>` : ""}</button>`;
    }
    const list = picked ? items.filter((i) => i.d === picked) : items.filter((i) => i.d >= today).slice(0, 5);
    el.innerHTML = `<div class="calbox"><div class="calf">${[["", "সব"], ["class", "ক্লাস"], ["exam", "পরীক্ষা"], ["notice", "নোটিশ"]].map(([v, l]) => `<button class="pill ${v === kind ? "on" : ""}" data-k="${v}">${l}</button>`).join("")}</div><div class="calh"><button data-m="-1" aria-label="আগের মাস">‹</button><b>${month.toLocaleDateString("bn-BD", { month: "long", year: "numeric" })}</b><button data-m="1" aria-label="পরের মাস">›</button></div>
<div class="calg">${["শনি", "রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র"].map((d) => `<em>${d}</em>`).join("")}${cells}</div></div>
<div class="agenda"><div class="calleg"><span><b style="background:#16a34a"></b>ক্লাস</span><span><b style="background:#dc2626"></b>পরীক্ষা</span><span><b style="background:#7c3aed"></b>নোটিশ</span></div><h3 style="margin-top:8px">${picked ? "ওই দিনের আয়োজন" : "সামনের ক্লাস ও পরীক্ষা"}</h3>${list.length ? list.map(row).join("") : empty(picked ? "ওই দিন কিছু নেই।" : "নতুন রুটিন শীঘ্রই জানানো হবে।")}</div>`;
  }
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.k !== undefined) { kind = b.dataset.k; picked = null; }
    else if (b.dataset.m) { month = new Date(month.getFullYear(), month.getMonth() + +b.dataset.m, 1); picked = null; }
    else picked = picked === b.dataset.d ? null : b.dataset.d;
    draw();
  };
  draw();
}

// ছোট ও তথ্যভরা কোর্স কার্ড (উইং সেকশনে)
const miniCard = (c) => {
  const o = c.o, w = c.wings?.name || "";
  return `<a class="mc" href="course.html?id=${c.id}"><span class="mt ${w.startsWith("Nurs") ? "nu" : w.startsWith("Univ") ? "un" : ""}">${url(c.thumbnail_url) ? `<img src="${esc(c.thumbnail_url)}" alt="" loading="lazy">` : esc((c.title || "?")[0])}</span>
<span class="mb"><b>${esc(c.title)}</b><small>${o ? `<span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.500l6 3.500-6 3.500z"/></svg>${bn(o.done)}${o.total ? "/" + bn(o.total) : ""} ক্লাস</span><span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.500"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>${bn(o.exams.length)} পরীক্ষা</span><span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.500 3-5.500 6.500-5.500s6.500 2 6.500 5.500M16 5a3.500 3.500 0 0 1 0 7M18 14.800c2 .7 3.500 2.300 3.500 5.200"/></svg>${bn(o.students)} জন</span>` : esc(c.duration || "")}</small><em>${fee(c) <= 0 ? "ফ্রি" : "৳" + bn(fee(c))}${c.discount_price != null && c.discount_price < c.price ? ` <s>৳${bn(c.price)}</s>` : ""}</em></span></a>`;
};
