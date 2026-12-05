sb.from("notices").select("title").eq("is_published", true).order("created_at", { ascending: false }).limit(3).then(({ data }) => {
  if (data?.length) { $("#noticeBar").textContent = "📢 " + data.map((n) => n.title).join("  •  "); $("#noticeBar").hidden = false; }
});
settings().then((s) => { if (s.hero_title) $("#heroTitle").textContent = s.hero_title; if (s.hero_sub) $("#heroSub").textContent = s.hero_sub; });

(async () => {
  const { data, error } = await sb.from("courses").select("id,title,short_description,duration,price,discount_price,thumbnail_url,wings(name)").eq("status", "published").order("created_at", { ascending: false });
  const grid = $("#courseGrid");
  if (error || !data.length) { grid.innerHTML = empty(error ? "কোর্স লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।" : "শীঘ্রই কোর্স যোগ হবে।"); return; }
  const wings = [...new Set(data.map((c) => c.wings?.name).filter(Boolean))];
  const draw = (w) => {
    grid.innerHTML = data.filter((c) => !w || c.wings?.name === w).map((c) => courseCard(c, `<span class="chip ${fee(c) ? "" : "ok"}">${fee(c) ? "পেইড" : "ফ্রি"}</span>`)).join("");
    $("#filters").innerHTML = ["", ...wings].map((x) => `<button class="pill ${x === w ? "on" : ""}" data-w="${esc(x)}">${x ? esc(x) : "সব"}</button>`).join("");
  };
  $("#filters").onclick = (e) => { const b = e.target.closest("button"); if (b) draw(b.dataset.w); };
  draw("");
})();

const show = (id, html) => { if (html) { $(id + " .list").innerHTML = html; $(id).hidden = false; } };
sb.from("teachers").select("name,qualification,photo_url").eq("is_active", true).order("sort_order").then(({ data }) =>
  show("#teachers", data?.map((t) => `<div class="card who">${url(t.photo_url) ? `<img class="av" src="${esc(t.photo_url)}" alt="">` : `<span class="av">${esc(t.name[0])}</span>`}<div><h3>${esc(t.name)}</h3><small>${esc(t.qualification)}</small></div></div>`).join("")));
sb.from("testimonials").select("student_name,course_name,text,video_url").eq("is_published", true).order("created_at", { ascending: false }).then(({ data }) =>
  show("#reviews", data?.map((r) => `<article class="card">${embed(r.video_url) ? `<div class="player"><iframe src="${esc(embed(r.video_url))}" title="${esc(r.student_name)}" loading="lazy" allowfullscreen></iframe></div>` : ""}<h3>${esc(r.student_name)}</h3><small class="tag">${esc(r.course_name)}</small><p>${esc(r.text)}</p></article>`).join("")));

// হিরোর নমুনা প্রশ্ন
const Q = [["বাংলাদেশের জাতীয় ফুল কোনটি?", ["গোলাপ", "শাপলা", "রজনীগন্ধা", "জবা"], 1], ["মানবদেহের স্বাভাবিক তাপমাত্রা কত ফারেনহাইট?", ["৯৬.৪°", "৯৭.৫°", "৯৮.৬°", "১০০.৪°"], 2]];
let qi = 0;
function quiz() {
  const [q, o, a] = Q[qi], el = $("#quiz");
  el.innerHTML = `<small>নমুনা প্রশ্ন</small><h3>${q}</h3>${o.map((t, k) => `<button class="opt" data-k="${k}"><i>${LETTER[k]}</i>${t}</button>`).join("")}<button class="linkb" id="nx">পরের প্রশ্ন →</button>`;
  $$(".opt", el).forEach((b) => b.onclick = () => { $$(".opt", el).forEach((x) => { x.disabled = true; if (+x.dataset.k === a) x.classList.add("ok"); }); if (+b.dataset.k !== a) b.classList.add("no"); });
  $("#nx").onclick = () => { qi = (qi + 1) % Q.length; quiz(); };
}
quiz();
