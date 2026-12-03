const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const bn = (n) => Number(n).toLocaleString("bn-BD");

// লগইন থাকলে মেনুতে "ড্যাশবোর্ড"
sb.auth.getSession().then(({ data }) => {
  const a = $("#authLink");
  if (a && data.session) { a.textContent = "ড্যাশবোর্ড"; a.href = "dashboard.html"; }
});

// কোর্স তালিকা (Supabase থেকে)
const grid = $("#courseGrid");
if (grid) (async () => {
  const { data, error } = await sb.from("courses")
    .select("title,short_description,duration,price,discount_price,wings(name)")
    .eq("status", "published").order("created_at", { ascending: false });
  const real = !error && data && data.length;
  const rows = real ? data : [
    { title: "BCS প্রিলিমিনারি প্রস্তুতি", short_description: "বিষয়ভিত্তিক ক্লাস, মডেল টেস্ট ও রিভিশন।", duration: "৬ মাস", wings: { name: "Job Wing" } },
    { title: "প্রাইমারি শিক্ষক নিয়োগ", short_description: "সিলেবাস অনুযায়ী পূর্ণ প্রস্তুতি ও নিয়মিত পরীক্ষা।", duration: "৪ মাস", wings: { name: "Job Wing" } },
    { title: "নার্সিং ভর্তি প্রস্তুতি", short_description: "জীববিজ্ঞান, রসায়ন, ইংরেজি ও ফাইনাল মডেল টেস্ট।", duration: "৩ মাস", wings: { name: "Nursing Wing" } },
  ];
  grid.innerHTML = rows.map((c) => {
    const w = c.wings?.name || "";
    const fee = !real ? "<b>ফি জানতে যোগাযোগ করুন</b>"
      : c.discount_price ? `<span><s>৳${bn(c.price)}</s> <b>৳${bn(c.discount_price)}</b></span>` : `<b>৳${bn(c.price)}</b>`;
    return `<article class="course"><span class="tag ${w.startsWith("Nurs") ? "nu" : ""}">${esc(w)}</span><h3>${esc(c.title)}</h3><p>${esc(c.short_description)}</p><div class="meta"><span>${esc(c.duration)}</span>${fee}</div><a class="btn n" href="login.html">ভর্তি হন</a></article>`;
  }).join("");
  if (!real) $("#sampleNote").hidden = false;
})();

// হিরো সেকশনের নমুনা MCQ
const quiz = $("#quiz");
if (quiz) {
  const Q = [
    { q: "বাংলাদেশের জাতীয় ফুল কোনটি?", o: ["গোলাপ", "শাপলা", "রজনীগন্ধা", "জবা"], a: 1, e: "শাপলা বাংলাদেশের জাতীয় ফুল।" },
    { q: "মানবদেহের স্বাভাবিক তাপমাত্রা কত ফারেনহাইট?", o: ["৯৬.৪°", "৯৭.৫°", "৯৮.৬°", "১০০.৪°"], a: 2, e: "স্বাভাবিক গড় তাপমাত্রা প্রায় ৯৮.৬°F (৩৭°C)।" },
  ];
  let i = 0;
  const L = ["ক", "খ", "গ", "ঘ"];
  const draw = () => {
    const x = Q[i];
    quiz.innerHTML = `<small>নমুনা প্রশ্ন, উত্তর বেছে দেখুন</small><h3>${esc(x.q)}</h3>` +
      x.o.map((t, k) => `<button class="opt" data-k="${k}"><i>${L[k]}</i>${esc(t)}</button>`).join("") +
      `<p class="exp" id="exp"></p><button class="nx" id="nx">পরের প্রশ্ন</button>`;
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
