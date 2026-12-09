sb.from("notices").select("title").eq("is_published", true).order("created_at", { ascending: false }).limit(5).then(({ data }) => {
  if (!data?.length) return;
  $("#ticker span").textContent = data.map((n) => n.title).join("     ✦     "); $("#ticker").hidden = false;
});

settings().then((s) => {
  if (s.hero_title) $("#heroTitle").textContent = s.hero_title;
  if (s.hero_sub) $("#heroSub").textContent = s.hero_sub;
  const name = s.sir_name || "পল্টন স্যার";
  $("#sirName").textContent = name; $("#sirTitle").textContent = s.sir_title || "পরিচালক, পল্টন’স একাডেমি";
  // ছবি: সেটিংসের লিংক, না থাকলে রিপোর sir.jpg, সেটাও না থাকলে নামের অক্ষর
  const img = new Image();
  img.onload = () => { img.alt = name; $("#sirPhoto").replaceChildren(img); if (s.sir_message) $("#sirFace").src = img.src; $("#sirFace").hidden = !s.sir_message; };
  img.src = url(s.sir_photo_url) || "sir.jpg";
  img.onerror = () => { if (!$("#sirPhoto img:not([hidden])")) $("#sirPhoto").textContent = "প"; };
  if (s.sir_message) { $("#sirQuote").textContent = s.sir_message; $("#sirBy").textContent = name; $("#sir").hidden = false; reveal(); }
});

(async () => {
  const { data, error } = await allCourses();
  const list = data || [];
  $("#wingCards").innerHTML = wingCards(error ? null : list);
  const track = $("#courseGrid");
  const draw = (k) => {
    const rows = list.filter((c) => !k || inWing(c, k));
    track.innerHTML = rows.length ? rows.map(card).join("") : empty(error ? "কোর্স লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।" : "শীঘ্রই কোর্স যোগ হবে।");
    track.scrollLeft = 0;
    $("#filters").innerHTML = [["", "সবগুলো"], ["university", "বিশ্ববিদ্যালয়"], ["job", "জব প্রস্তুতি"], ["nursing", "নার্সিং"]].map(([v, l]) => `<button class="pill ${v === k ? "on" : ""}" data-w="${v}">${l}</button>`).join("");
  };
  $("#filters").onclick = (e) => { const b = e.target.closest("button"); if (b) draw(b.dataset.w); };
  draw("");
  $$("[data-slide]").forEach((b) => b.onclick = () => track.scrollBy({ left: +b.dataset.slide * track.clientWidth * .8, behavior: "smooth" }));
 // হোম পেজের JS-এ  $("#rows").innerHTML = Object.entries(WINGS).map(...  থেকে  }).join("");  পর্যন্ত
// পুরো অংশটা মুছে নিচের কোড বসান। বাকি সব আগের মতোই থাকবে।

$("#rows").innerHTML = Object.entries(WINGS).map(([k, w]) => {
  const rows = list.filter((c) => inWing(c, k));
  const loop = rows.length > 1;
  // কার্ড কম হলে বারবার বসিয়ে জায়গা ভরানো, যাতে লুপে ফাঁকা না দেখায়
  const base = loop && rows.length < 4 ? Array(Math.ceil(4 / rows.length)).fill(rows).flat() : rows;
  const cards = base.map(card).join("");
  const slider = rows.length
    ? `<div class="ptrack ${loop ? "loop" : ""}" style="--n:${base.length}">${cards}${loop ? `<div class="dup" aria-hidden="true">${cards}</div>` : ""}</div>`
    : empty("এই উইং-এর কোর্স শীঘ্রই আসছে।");
  return `<div class="promo ${k} rv" data-i="${w.icon}"><div><small>${w.icon} ${w.name}</small><h3>${w.text}</h3><p>${w.items.join(" · ")}</p><a class="btn" href="wing.html?w=${k}">সব কোর্স দেখুন →</a></div>
<div class="pslide">${slider}</div></div>`;
}).join("");
  reveal();
})();

calendar($("#cal"));

sb.from("teachers").select("name,qualification,photo_url").eq("is_active", true).order("sort_order").then(({ data }) => {
  if (!data?.length) return;
  const one = (t) => `<div class="teacher">${url(t.photo_url) ? `<img src="${esc(t.photo_url)}" alt="${esc(t.name)}" loading="lazy">` : `<div>${esc(t.name[0])}</div>`}<b>${esc(t.name)}</b><small>${esc(t.qualification)}</small></div>`;
  const loop = data.length > 4; // বেশি শিক্ষক হলে নিজে নিজে ঘুরবে
  $("#teacherTrack").innerHTML = data.map(one).join("") + (loop ? `<div class="dup" aria-hidden="true">${data.map(one).join("")}</div>` : "");
  $("#teacherTrack").classList.toggle("loop", loop); $("#teachers").hidden = false; reveal();
});

sb.from("testimonials").select("student_name,course_name,text,video_url,photo_url").eq("is_published", true).order("created_at", { ascending: false }).limit(9).then(({ data }) => {
  if (!data?.length) return;
  $("#reviews .grid").innerHTML = data.map((r) => `<article class="card review">${embed(r.video_url) ? `<div class="player"><iframe src="${esc(embed(r.video_url))}" title="${esc(r.student_name)}" loading="lazy" allowfullscreen></iframe></div>` : url(r.photo_url) ? `<div class="rphoto"><img src="${esc(r.photo_url)}" alt="${esc(r.student_name)}" loading="lazy"><i>📸</i></div>` : ""}<p>${esc(r.text)}</p><b>${esc(r.student_name)}</b><small class="tag">${esc(r.course_name)}</small></article>`).join("");
  $("#reviews").hidden = false; reveal();
});

// ফ্রি ক্লাস: যেসব লেসনে "ফ্রি প্রিভিউ" টিক দেওয়া
sb.from("lessons").select("id,title,video_url,courses(title)").eq("is_preview", true).eq("is_active", true).order("created_at", { ascending: false }).limit(8).then(({ data }) => {
  const list = (data || []).filter((l) => embed(l.video_url));
  if (!list.length) return;
  const play = (i) => {
    $("#fcPlayer").innerHTML = `<iframe src="${esc(embed(list[i].video_url))}" title="${esc(list[i].title)}" loading="lazy" allowfullscreen></iframe>`;
    $("#fcList").innerHTML = list.map((l, k) => `<button class="item ${k === i ? "on" : ""}" data-i="${k}"><span>▶ ${esc(l.title)}<small>${esc(l.courses?.title || "")}</small></span></button>`).join("");
  };
  $("#fcList").onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) play(+b.dataset.i); };
  $("#free").hidden = false; play(0); reveal();
});
reveal();

// শিক্ষার্থীদের সাফল্য: প্রতিটি কার্ড ছবি বা ভিডিও
sb.from("student_success").select("*").eq("is_published", true).order("created_at", { ascending: false }).limit(9).then(({ data }) => {
  if (!data?.length) { $("#success").hidden = true; return; }
  $("#succGrid").innerHTML = data.map((s) => `<div class="qcard ${s.wing || ""}"><div class="qh">${url(s.photo_url) ? `<img src="${esc(s.photo_url)}" alt="" loading="lazy">` : embed(s.video_url) ? `<span class="svid">🎬</span>` : "<span>🏆</span>"}</div>
<div class="qb"><small>${esc(s.name || "")}${s.course_title || s.courses?.title ? " · " + esc(s.course_title || s.courses?.title) : ""}</small><b>${esc(s.title || s.name || "সাফল্য")}</b>${s.description ? `<p>${esc(s.description)}</p>` : ""}${embed(s.video_url) ? `<a class="btn o sm" href="${esc(s.video_url)}" target="_blank" rel="noopener">▶ ভিডিও দেখুন</a>` : ""}</div></div>`).join("");
  reveal();
}).catch(() => { $("#success").hidden = true; });
