// বিজ্ঞাপন ব্যানার: অ্যাডমিন যেটা চালু করেছে সেটাই দেখাবে, না থাকলে জায়গা ফাঁকা থাকবে না
renderBanners("home", $("#adBanners")).then(() => { $("#adBand").hidden = $("#adBanners").hidden; });

sb.from("notices").select("title").eq("is_published", true).order("created_at", { ascending: false }).limit(5).then(({ data }) => {
  if (!data?.length) return;
  $("#ticker span").textContent = data.map((n) => n.title).join("     ✦     "); $("#ticker").hidden = false;
});

settings().then((s) => {
  { // দুই অংশে ভেঙে দুই রঙ ও শব্দ ধরে অ্যানিমেশন
    const t = String(s.hero_title || $("#heroTitle").textContent).trim(), m = t.match(/^(.+?[,،।—:])\s*(.+)$/), ws = t.split(/\s+/), half = Math.ceil(ws.length / 2);
    const [a, b] = m ? [m[1], m[2]] : [ws.slice(0, half).join(" "), ws.slice(half).join(" ")];
    let n = 0; const wr = (x) => x.split(/\s+/).filter(Boolean).map((w) => `<span class="w" style="--i:${n++}">${esc(w)}</span>`).join(" ");
    $("#heroTitle").innerHTML = `<span class="h1a">${wr(a)}</span>${b ? `<span class="h1b">${wr(b)}</span>` : ""}`;
  }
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

const WTAG = { job: "জব", university: "বিশ্ববিদ্যালয়", nursing: "নার্সিং" };

// ===== লাইটবক্স (ভিডিও / ছবি বড় করে দেখা) =====
let lb = null;
const closeLb = () => { if (lb) { lb.remove(); lb = null; } };
(window.__leave ||= []).push(closeLb);
const openLb = (html) => {
  closeLb(); lb = document.createElement("div"); lb.className = "lb";
  lb.innerHTML = `<button class="lb-x" aria-label="বন্ধ করুন">✕</button><div class="lb-in">${html}</div>`;
  lb.onclick = (e) => { if (e.target === lb || e.target.closest(".lb-x")) closeLb(); };
  document.body.appendChild(lb);
};
addEventListener("keydown", (e) => { if (e.key === "Escape") closeLb(); });
const ytId = (u) => (String(u || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/) || [])[1];
const WCOL = { job: "#2563eb", university: "#7c3aed", nursing: "#059669" };
const WICO = { job: "💼", university: "🎓", nursing: "🩺" };
const WTABS = [["", "সব"], ["job", "💼 জব"], ["university", "🎓 বিশ্ববিদ্যালয়"], ["nursing", "🩺 নার্সিং"]];
const tabsHtml = (k) => WTABS.map(([v, l]) => `<button class="pill ${v === k ? "on" : ""}" data-w="${v}" ${v ? `style="--wc:${WCOL[v]}"` : ""}>${l}</button>`).join("");
const initials = (n) => esc(String(n || "?").trim().slice(0, 1));
const stars = (n) => `<span class="rw-st" aria-label="${n} স্টার">${"★".repeat(Math.max(0, Math.min(5, n)))}${"☆".repeat(5 - Math.max(0, Math.min(5, n)))}</span>`;
const playSvg = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';

// ===== রিভিউ ওয়াল: ভিডিও, স্ক্রিনশট ও লেখা, উইং ট্যাবসহ =====
sb.from("testimonials").select("*").eq("is_published", true).order("created_at", { ascending: false }).limit(40).then(({ data }) => {
  if (!data?.length) return;
  const track = $("#rwTrack");
  const card = (r) => {
    const v = embed(r.video_url), p = url(r.photo_url), yid = ytId(r.video_url), wk = WCOL[r.wing] ? r.wing : "";
    const who = `<div class="rw-who"><i class="rw-av" ${wk ? `style="background:${WCOL[wk]}"` : ""}>${initials(r.student_name)}</i><span><b>${esc(r.student_name)}</b>${r.course_name ? `<small>${esc(r.course_name)}</small>` : ""}</span></div>`;
    const tag = wk ? `<i class="rw-tag" style="background:${WCOL[wk]}">${WICO[wk]}</i>` : "";
    if (v) return `<article style="--wc:${WCOL[wk] || '#6366f1'}" class="rw-c vid" data-v="${esc(v)}" tabindex="0" role="button" aria-label="${esc(r.student_name)}-এর ভিডিও রিভিউ চালান"><div class="rw-m" ${yid ? `style="background-image:url(https://i.ytimg.com/vi/${yid}/hqdefault.jpg)"` : ""}><span class="rw-play">${playSvg}</span><i class="rbadge">▶ ভিডিও</i>${tag}</div><div class="rw-f">${who}${r.text ? `<p>${esc(r.text)}</p>` : ""}</div></article>`;
    if (p) return `<article style="--wc:${WCOL[wk] || '#6366f1'}" class="rw-c pic" data-p="${esc(r.photo_url)}" tabindex="0" role="button" aria-label="${esc(r.student_name)}-এর রিভিউ বড় করে দেখুন"><div class="rw-m"><img src="${esc(r.photo_url)}" alt="${esc(r.student_name)}-এর রিভিউ" loading="lazy"><i class="rbadge">💬 রিভিউ</i>${tag}</div><div class="rw-f">${who}${r.text ? `<p>${esc(r.text)}</p>` : ""}</div></article>`;
    return `<article style="--wc:${WCOL[wk] || '#6366f1'}" class="rw-c txt"><div class="rw-q"><span class="rw-qm">“</span>${stars(r.rating || 5)}<blockquote>${esc(r.text || "")}</blockquote></div><div class="rw-f">${who}${tag}</div></article>`;
  };
  const draw = (k) => {
    const rows = data.filter((r) => !k || r.wing === k);
    track.innerHTML = rows.length ? rows.map(card).join("") : `<p class="rw-empty">এই উইং-এর রিভিউ শীঘ্রই আসছে।</p>`;
    track.scrollLeft = 0; $("#rwTabs").innerHTML = tabsHtml(k);
  };
  $("#rwTabs").onclick = (e) => { const b = e.target.closest("button"); if (b) draw(b.dataset.w); };
  const act = (c) => { if (!c) return; if (c.dataset.v) openLb(`<iframe src="${c.dataset.v}${c.dataset.v.includes("?") ? "&" : "?"}autoplay=1" title="রিভিউ ভিডিও" allow="autoplay;fullscreen" allowfullscreen></iframe>`); else if (c.dataset.p) openLb(`<img src="${c.dataset.p}" alt="রিভিউ">`); };
  track.onclick = (e) => act(e.target.closest(".rw-c"));
  track.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e.target.closest(".rw-c")); } };
  $$("[data-rw]").forEach((b) => b.onclick = () => track.scrollBy({ left: +b.dataset.rw * track.clientWidth * .8, behavior: "smooth" }));
  draw(""); $("#reviews").hidden = false; reveal();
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

// ===== সাফল্য: রঙিন টপার-ওয়াল (ছবি আগে, উইং-রঙের কার্ড, ফিচার্ড কার্ড, কাউন্টার, লাইটবক্স) =====
const TWP = { job: ["#2563eb", "#1e3a8a"], university: ["#7c3aed", "#4c1d95"], nursing: ["#059669", "#064e3b"] };
const TWX = [["#f59e0b", "#b45309"], ["#e11d48", "#9f1239"], ["#0891b2", "#155e75"], ["#ea580c", "#9a3412"]];
sb.from("student_success").select("*", { count: "exact" }).eq("is_published", true).order("created_at", { ascending: false }).limit(24).then(({ data, count }) => {
  if (!data?.length) { $("#success").hidden = true; return; }
  const box = $("#succGrid"), total = count || data.length;
  const pal = (s, i) => TWP[s.wing] || TWX[i % TWX.length];
  const card = (s, i) => {
    const v = embed(s.video_url), p = url(s.photo_url), rp = url(s.result_photo_url), yid = ytId(s.video_url), place = s.course_title || s.courses?.title || "", wk = WCOL[s.wing] ? s.wing : "", [c1, c2] = pal(s, i);
    const img = p ? `<img src="${esc(s.photo_url)}" alt="${esc(s.name || s.title || "")}" loading="lazy" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'tw-ini',textContent:'${initials(s.name || s.title)}'}))">` : yid ? `<img src="https://i.ytimg.com/vi/${yid}/hqdefault.jpg" alt="" loading="lazy">` : `<span class="tw-ini">${initials(s.name || s.title)}</span>`;
    const open = v ? `data-v="${esc(v)}"` : p ? `data-p="${esc(s.photo_url)}"` : "";
    return `<article class="tw-c ${i === 0 && !box.dataset.k ? "feat" : ""} ${v ? "vid" : ""}" style="--wc:${c1};--wd:${c2}" ${open} ${open ? `tabindex="0" role="button" aria-label="${esc(s.name || s.title || "")} — বড় করে দেখুন"` : ""}>
<i class="tw-o1"></i><i class="tw-o2"></i>
<div class="tw-ph">${img}${v ? `<span class="tw-play">${playSvg}</span>` : p ? `<span class="tw-zm" aria-hidden="true">⤢</span>` : ""}${wk ? `<i class="tw-wing">${WICO[wk]} ${WTAG[wk]}</i>` : ""}</div>
<div class="tw-bd">${s.badge ? `<span class="tw-rb">★ ${esc(s.badge)}</span>` : ""}${s.title ? `<strong class="tw-ti">${esc(s.title)}</strong>` : ""}<b class="tw-nm">${esc(s.name || "")}</b>${place ? `<small class="tw-pl">🎓 ${esc(place)}</small>` : ""}${s.description ? `<p class="tw-q">“${esc(s.description)}”</p>` : ""}${rp ? `<button class="tw-rs" type="button" data-r="${esc(s.result_photo_url)}">📄 ফলাফল দেখুন</button>` : ""}</div></article>`;
  };
  const stat = (n, l, ic, c) => `<div class="tw-st" style="--wc:${c}"><i>${ic}</i><span><b data-n="${n}">${bn(n)}${n >= 10 ? "+" : ""}</b><small>${l}</small></span></div>`;
  const runCount = () => $$("#twStats [data-n]").forEach((el) => { const to = +el.dataset.n, t0 = performance.now(); el.textContent = bn(0); const step = (t) => { const k = Math.min(1, (t - t0) / 1100); el.textContent = bn(Math.round(to * (1 - Math.pow(1 - k, 3)))) + (k === 1 && to >= 10 ? "+" : ""); if (k < 1 && document.body.contains(el)) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  $("#twStats").innerHTML = stat(total, "সফল শিক্ষার্থী", "🏆", "#f59e0b") + Object.keys(WCOL).map((k) => ({ k, n: data.filter((r) => r.wing === k).length })).filter((x) => x.n).map((x) => stat(x.n, WTAG[x.k] + " উইং", WICO[x.k], WCOL[x.k])).join("");
  let counted = false;
  new IntersectionObserver((en, ob) => { if (en[0].isIntersecting && !counted) { counted = true; runCount(); ob.disconnect(); } }, { threshold: .3 }).observe($("#twStats"));
  const draw = (k) => {
    const rows = data.filter((r) => !k || r.wing === k); box.dataset.k = k;
    box.innerHTML = rows.length ? rows.map(card).join("") : `<p class="rw-empty">এই উইং-এর সাফল্যের গল্প শীঘ্রই আসছে।</p>`;
    box.scrollLeft = 0; $("#sxTabs").innerHTML = tabsHtml(k); reveal();
  };
  $("#sxTabs").onclick = (e) => { const b = e.target.closest("button"); if (b) draw(b.dataset.w); };
  const act = (c) => {
    if (!c) return;
    if (c.dataset.v) openLb(`<iframe src="${c.dataset.v}${c.dataset.v.includes("?") ? "&" : "?"}autoplay=1" title="সাফল্যের ভিডিও" allow="autoplay;fullscreen" allowfullscreen></iframe>`);
    else if (c.dataset.p) openLb(`<img src="${esc(c.dataset.p)}" alt="সাফল্যের ছবি">`);
  };
  box.onclick = (e) => { const r = e.target.closest("[data-r]"); if (r) { e.stopPropagation(); return openLb(`<img src="${esc(r.dataset.r)}" alt="ফলাফল">`); } act(e.target.closest(".tw-c")); };
  box.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e.target.closest(".tw-c")); } };
  // মোবাইলে নিজে নিজে স্লাইড হবে (ছুঁলে থামবে)
  let hold = 0; ["pointerdown", "wheel", "touchstart"].forEach((ev) => box.addEventListener(ev, () => { hold = Date.now() + 9000; }, { passive: true }));
  const auto = setInterval(() => {
    if (!document.body.contains(box)) return clearInterval(auto);
    if (!matchMedia("(max-width:560px)").matches || Date.now() < hold || box.scrollWidth <= box.clientWidth) return;
    const step = box.firstElementChild.offsetWidth + 12; box.scrollTo({ left: box.scrollLeft + step >= box.scrollWidth - 4 ? 0 : box.scrollLeft + step, behavior: "smooth" });
  }, 3600);
  draw(""); $("#success").hidden = false;
}).catch(() => { $("#success").hidden = true; });
