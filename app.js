const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const bn = (n) => Number(n).toLocaleString("bn-BD");
const ytId = (u) => (String(u || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];

sb.auth.getSession().then(({ data }) => {
  const a = $("#authLink");
  if (a && data.session) { a.textContent = "ড্যাশবোর্ড"; a.href = "dashboard.html"; }
});

const show = (id, html) => { const s = $(id); if (s && html) { s.querySelector(".list").innerHTML = html; s.hidden = false; } };

// নোটিশ
if ($("#noticeBar")) sb.from("notices").select("title").eq("is_published", true).order("created_at", { ascending: false }).limit(5)
  .then(({ data }) => { if (data?.length) $("#noticeBar").textContent = "নোটিশ: " + data.map((n) => n.title).join("  |  "); });

// কোর্স
const grid = $("#courseGrid");
if (grid) (async () => {
  const { data, error } = await sb.from("courses").select("title,short_description,duration,price,discount_price,thumbnail_url,wings(name)")
    .eq("status", "published").order("created_at", { ascending: false });
  const real = !error && data && data.length;
  const rows = real ? data : [
    { title: "BCS প্রিলিমিনারি প্রস্তুতি", short_description: "বিষয়ভিত্তিক ক্লাস, মডেল টেস্ট ও রিভিশন।", duration: "৬ মাস", wings: { name: "Job Wing" } },
    { title: "প্রাইমারি শিক্ষক নিয়োগ", short_description: "সিলেবাস অনুযায়ী পূর্ণ প্রস্তুতি ও নিয়মিত পরীক্ষা।", duration: "৪ মাস", wings: { name: "Job Wing" } },
    { title: "নার্সিং ভর্তি প্রস্তুতি", short_description: "জীববিজ্ঞান, রসায়ন, ইংরেজি ও ফাইনাল মডেল টেস্ট।", duration: "৩ মাস", wings: { name: "Nursing Wing" } },
  ];
  grid.innerHTML = rows.map((c) => {
    const w = c.wings?.name || "";
    const fee = !real ? "<b>ফি জানতে যোগাযোগ করুন</b>" : c.discount_price ? `<span><s>৳${bn(c.price)}</s> <b>৳${bn(c.discount_price)}</b></span>` : `<b>৳${bn(c.price)}</b>`;
    const th = c.thumbnail_url ? `<img class="th" src="${esc(c.thumbnail_url)}" alt="" loading="lazy">` : `<div class="th"></div>`;
    return `<article class="course">${th}<span class="tag ${w.startsWith("Nurs") ? "nu" : ""}">${esc(w)}</span><h3>${esc(c.title)}</h3><p>${esc(c.short_description)}</p><div class="meta"><span>${esc(c.duration)}</span>${fee}</div><a class="btn n" href="apply.html">ভর্তি হন</a></article>`;
  }).join("");
  if (!real) $("#sampleNote").hidden = false;
})();

// শিক্ষক
if ($("#teachers")) sb.from("teachers").select("name,qualification,photo_url").eq("is_active", true).order("sort_order")
  .then(({ data }) => show("#teachers", data?.length && data.map((t) => `<div class="tc">${t.photo_url ? `<img class="av" src="${esc(t.photo_url)}" alt="" loading="lazy">` : `<div class="av">${esc(t.name[0])}</div>`}<h3>${esc(t.name)}</h3><p>${esc(t.qualification)}</p></div>`).join("")));

// রিভিউ (YouTube Unlisted embed)
if ($("#reviews")) sb.from("testimonials").select("student_name,course_name,text,video_url").eq("is_published", true).order("created_at", { ascending: false })
  .then(({ data }) => show("#reviews", data?.length && data.map((r) => {
    const id = ytId(r.video_url);
    const v = id ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="${esc(r.student_name)}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>` : "";
    return `<article class="rc">${v}<div><h3>${esc(r.student_name)}</h3><small>${esc(r.course_name)}</small><p>${esc(r.text)}</p></div></article>`;
  }).join("")));

// হিরোর নমুনা MCQ
const quiz = $("#quiz");
if (quiz) {
  const Q = [
    { q: "বাংলাদেশের জাতীয় ফুল কোনটি?", o: ["গোলাপ", "শাপলা", "রজনীগন্ধা", "জবা"], a: 1, e: "শাপলা বাংলাদেশের জাতীয় ফুল।" },
    { q: "মানবদেহের স্বাভাবিক তাপমাত্রা কত ফারেনহাইট?", o: ["৯৬.৪°", "৯৭.৫°", "৯৮.৬°", "১০০.৪°"], a: 2, e: "স্বাভাবিক গড় তাপমাত্রা প্রায় ৯৮.৬°F (৩৭°C)।" },
  ];
  let i = 0; const L = ["ক", "খ", "গ", "ঘ"];
  const draw = () => {
    const x = Q[i];
    quiz.innerHTML = `<small>নমুনা প্রশ্ন, উত্তর বেছে দেখুন</small><h3>${esc(x.q)}</h3>` + x.o.map((t, k) => `<button class="opt" data-k="${k}"><i>${L[k]}</i>${esc(t)}</button>`).join("") + `<p class="exp" id="exp"></p><button class="nx" id="nx">পরের প্রশ্ন</button>`;
    quiz.querySelectorAll(".opt").forEach((b) => b.onclick = () => {
      const k = +b.dataset.k;
      quiz.querySelectorAll(".opt").forEach((o) => { o.disabled = true; if (+o.dataset.k === x.a) o.classList.add("ok"); });
      if (k !== x.a) b.classList.add("no");
      $("#exp").textContent = (k === x.a ? "সঠিক উত্তর। " : "ভুল উত্তর। ") + x.e;
    });
    $("#nx").onclick = () => { i = (i + 1) % Q.length; draw(); };
  };
  draw();
}
