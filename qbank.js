(async () => {
  const root = $("#qb"), U = param("u"), N = param("n"), tab = param("tab") === "notes" ? "notes" : "uni";
  const GR = ["#4338ca,#7c3aed", "#0f766e,#10b981", "#be123c,#f43f5e", "#1d4ed8,#38bdf8", "#c2410c,#f59e0b", "#6d28d9,#d946ef"];
  const grad = (i) => `linear-gradient(135deg,${GR[i % GR.length].split(",").join(",")})`;
  const head = (t) => `<div class="stitle rv"><h2>প্রশ্ন<em>ব্যাংক</em></h2><p>বিশ্ববিদ্যালয়ভিত্তিক বিগত বছরের পুরো প্রশ্নপত্র — উত্তরসহ পড়ুন, তারপর নিজে অনুশীলন করুন।</p></div>
<div class="qtabs"><a class="${t === "uni" ? "on" : ""}" href="qbank.html">🏛️ বিশ্ববিদ্যালয় প্রশ্নব্যাংক</a><a class="${t === "notes" ? "on" : ""}" href="qbank.html?tab=notes">📄 PDF নোট ও আর্কাইভ</a></div>`;

  // ---------- PDF নোট ও আর্কাইভ (আগের তালিকা) ----------
  if (tab === "notes") {
    root.innerHTML = head("notes") + '<div class="chips" id="wingf"></div><div class="chips" id="catf"></div><input id="find" placeholder="খুঁজুন..." style="max-width:420px;margin:12px 0"><div id="list"><p>লোড হচ্ছে...</p></div>';
    const { data } = await sb.from("question_banks").select("*").eq("is_published", true).order("sort_order");
    const rows = data || [];
    let wing = WINGS[param("w")] ? param("w") : "", cat = "", s = "";
    const draw = () => {
      $("#wingf").innerHTML = [["", "সব উইং"], ...Object.entries(WINGS).map(([k, w]) => [k, w.bn])].map(([k, l]) => `<button class="pill ${k === wing ? "on" : ""}" data-w="${k}">${l}</button>`).join("");
      const inW = rows.filter((r) => !wing || r.wing === wing), cats = [...new Set(inW.map((r) => r.category).filter(Boolean))];
      if (cat && !cats.includes(cat)) cat = "";
      $("#catf").innerHTML = cats.length ? [["", "সব ক্যাটাগরি"], ...cats.map((c) => [c, c])].map(([k, l]) => `<button class="pill ${k === cat ? "on" : ""}" data-c="${esc(k)}">${esc(l)}</button>`).join("") : "";
      const list = inW.filter((r) => (!cat || r.category === cat) && `${r.title} ${r.description || ""} ${r.category}`.toLowerCase().includes(s));
      $("#list").innerHTML = list.length ? `<div class="qgrid">${list.map((r) => `<div class="qcard ${r.wing}"><div class="qh">${url(r.thumbnail_url) ? `<img src="${esc(r.thumbnail_url)}" alt="" loading="lazy">` : `<span>${r.kind === "notes" ? "📄" : "📚"}</span>`}</div>
<div class="qb"><small><span class="wing-tag ${r.wing || ""}">${esc(WINGS[r.wing]?.bn || "")}</span>${r.category ? " · " + esc(r.category) : ""} · ${r.kind === "notes" ? "PDF নোট" : "প্রশ্নব্যাংক"}</small><b>${esc(r.title)}</b>${r.description ? `<p>${esc(r.description)}</p>` : ""}<a class="btn sm" target="_blank" rel="noopener" href="${esc(r.drive_url)}">খুলুন / ডাউনলোড</a></div></div>`).join("")}</div>` : empty("এখনো কিছু যোগ হয়নি।");
    };
    $("#wingf").onclick = (e) => { const b = e.target.closest("button"); if (b) { wing = b.dataset.w; cat = ""; draw(); } };
    $("#catf").onclick = (e) => { const b = e.target.closest("button"); if (b) { cat = b.dataset.c; draw(); } };
    $("#find").oninput = (e) => { s = e.target.value.toLowerCase(); draw(); };
    draw(); reveal();
    return;
  }

  // ---------- বিশ্ববিদ্যালয় → ইউনিট → প্রশ্নপত্র ----------
  const [u, n, p, qs] = await Promise.all([
    sb.from("qb_universities").select("*").eq("is_published", true).order("sort_order"),
    sb.from("qb_units").select("*").eq("is_published", true).order("sort_order"),
    sb.from("qb_papers").select("*").eq("is_published", true).order("year", { ascending: false }),
    sb.from("qb_questions").select("paper_id").limit(30000),
  ]);
  if (u.error) {
    root.innerHTML = head("uni") + empty("প্রশ্নব্যাংক এখনো চালু হয়নি। (অ্যাডমিন: update-11.sql চালান)", '<a class="btn" href="qbank.html?tab=notes">PDF নোট দেখুন</a>');
    return;
  }
  const unis = u.data || [], units = n.data || [], papers = p.data || [], cnt = {};
  (qs.data || []).forEach((r) => { cnt[r.paper_id] = (cnt[r.paper_id] || 0) + 1; });
  const unitsOf = (id) => units.filter((x) => x.university_id === id), papersOf = (uid) => papers.filter((x) => x.unit_id === uid);
  const papersOfUni = (id) => unitsOf(id).flatMap((x) => papersOf(x.id));
  const logo = (x, i) => url(x.logo_url) ? `<img src="${esc(x.logo_url)}" alt="">` : esc((x.short_name || x.name || "?").slice(0, 2));
  const crumbs = (...a) => `<p class="qcr">${a.map(([l, h]) => (h ? `<a href="${h}">${esc(l)}</a>` : `<b>${esc(l)}</b>`)).join(" › ")}</p>`;

  const paperCard = (x) => {
    const c = cnt[x.id] || 0;
    return `<div class="qpc"><div class="qy"><b>${x.year ? bn(x.year).replace(/,/g, "") : "—"}</b><small>${esc(x.session || "সাল")}</small></div>
<div class="qpb"><b>${esc(x.title)}</b><span class="qm"><i>❓ ${bn(c)}টি প্রশ্ন</i><i>⏱ ${bn(x.duration_min || 0)} মিনিট</i>${x.full_marks ? `<i>🎯 ${bn(x.full_marks)} নম্বর</i>` : ""}${Number(x.negative_mark) ? `<i>➖ ${bn(x.negative_mark)} নেগেটিভ</i>` : ""}</span></div>
<div class="qpa">${c ? `<a class="btn o sm" href="qpaper.html?id=${x.id}&mode=read">📖 পড়ুন (উত্তরসহ)</a><a class="btn sm" href="qpaper.html?id=${x.id}&mode=practice">✍️ অনুশীলন করুন</a>` : '<span class="chip wait">শীঘ্রই আসছে</span>'}${url(x.pdf_url) ? `<a class="btn g sm" target="_blank" rel="noopener" href="${esc(x.pdf_url)}">📄 PDF</a>` : ""}</div></div>`;
  };

  if (N) {
    const un = units.find((x) => x.id === N), uni = unis.find((x) => x.id === un?.university_id);
    if (!un || !uni) { root.innerHTML = head("uni") + empty("ইউনিট পাওয়া যায়নি।", '<a class="btn" href="qbank.html">সব বিশ্ববিদ্যালয়</a>'); return; }
    const list = papersOf(un.id);
    root.innerHTML = head("uni") + crumbs(["প্রশ্নব্যাংক", "qbank.html"], [uni.name, "qbank.html?u=" + uni.id], [un.name]) +
      `<div class="qhero" style="background:${grad(unis.indexOf(uni))}"><span class="ql">${logo(uni)}</span><div><h3>${esc(uni.name)} — ${esc(un.name)}</h3><p>${bn(list.length)}টি প্রশ্নপত্র${un.description ? " · " + esc(un.description) : ""}</p></div></div>` +
      (list.length ? `<div class="qplist">${list.map(paperCard).join("")}</div>` : empty("এই ইউনিটে এখনো প্রশ্নপত্র যোগ হয়নি।", `<a class="btn" href="qbank.html?u=${uni.id}">← অন্য ইউনিট</a>`));
    reveal(); return;
  }
  if (U) {
    const uni = unis.find((x) => x.id === U);
    if (!uni) { root.innerHTML = head("uni") + empty("বিশ্ববিদ্যালয় পাওয়া যায়নি।", '<a class="btn" href="qbank.html">সব বিশ্ববিদ্যালয়</a>'); return; }
    const us = unitsOf(uni.id), i = unis.indexOf(uni);
    root.innerHTML = head("uni") + crumbs(["প্রশ্নব্যাংক", "qbank.html"], [uni.name]) +
      `<div class="qhero" style="background:${grad(i)}"><span class="ql">${logo(uni)}</span><div><h3>${esc(uni.name)}</h3><p>${bn(us.length)}টি ইউনিট · ${bn(papersOfUni(uni.id).length)}টি প্রশ্নপত্র${uni.description ? " · " + esc(uni.description) : ""}</p></div></div>` +
      (us.length ? `<div class="qug">${us.map((x, k) => `<a class="quc" href="qbank.html?n=${x.id}" style="--g:${grad(i + k + 1)}"><span class="qn">${esc(x.name)}</span><small>${bn(papersOf(x.id).length)}টি প্রশ্নপত্র</small><i>দেখুন →</i></a>`).join("")}</div>` : empty("এই বিশ্ববিদ্যালয়ে এখনো ইউনিট যোগ হয়নি।"));
    reveal(); return;
  }
  let s = "";
  const draw = () => {
    const l = unis.filter((x) => `${x.name} ${x.short_name || ""}`.toLowerCase().includes(s));
    $("#ug").innerHTML = l.length ? l.map((x) => { const i = unis.indexOf(x); return `<a class="quni" href="qbank.html?u=${x.id}" style="--g:${grad(i)}"><span class="ql">${logo(x)}</span><b>${esc(x.name)}</b><small>${bn(unitsOf(x.id).length)}টি ইউনিট · ${bn(papersOfUni(x.id).length)}টি প্রশ্নপত্র</small><i>খুলুন →</i></a>`; }).join("") : empty(unis.length ? "কিছু পাওয়া যায়নি।" : "এখনো কোনো বিশ্ববিদ্যালয় যোগ হয়নি।");
  };
  root.innerHTML = head("uni") + `<input id="find" placeholder="বিশ্ববিদ্যালয় খুঁজুন..." style="max-width:420px;margin:6px 0 16px"><div class="qug" id="ug"></div>`;
  $("#find").oninput = (e) => { s = e.target.value.toLowerCase(); draw(); };
  draw(); reveal();
})();
