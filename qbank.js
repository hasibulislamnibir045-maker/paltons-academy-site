(async () => {
  const root = $("#qb"); root.addEventListener("click", (e) => { const d = e.target.closest("[data-dl]"); if (d) { e.preventDefault(); pdfGate(() => window.open(d.href, "_blank", "noopener")); } });
  const tab = param("tab") === "notes" ? "notes" : "uni";
  const head = (t) => `<div class="stitle rv"><h2>প্রশ্ন<em>ব্যাংক</em></h2><p>উইং বেছে ফোল্ডার খুলুন — বিগত বছরের পুরো প্রশ্নপত্র উত্তরসহ পড়ুন, অনুশীলন করুন, PDF নামান।</p></div>
<div class="qtabs"><a class="${t === "uni" ? "on" : ""}" href="qbank.html">📂 প্রশ্নব্যাংক</a><a class="${t === "notes" ? "on" : ""}" href="qbank.html?tab=notes">📄 PDF নোট ও আর্কাইভ</a></div>`;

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

  // ---------- উইং → ফোল্ডার (যত গভীরে খুশি) → প্রশ্নপত্র ----------
  const [fr, pr, qs] = await Promise.all([
    sb.from("qb_folders").select("*").eq("is_published", true).order("sort_order").order("created_at"),
    sb.from("qb_papers").select("*").eq("is_published", true).order("year", { ascending: false }),
    sb.from("qb_questions").select("paper_id").limit(30000),
  ]);
  if (fr.error) {
    root.innerHTML = head("uni") + empty("প্রশ্নব্যাংক এখনো চালু হয়নি। (অ্যাডমিন: update-11.sql ও update-12.sql চালান)", '<a class="btn" href="qbank.html?tab=notes">PDF নোট দেখুন</a>');
    return;
  }
  const folders = fr.data || [], papers = (pr.data || []).filter((x) => x.folder_id), cnt = {};
  (qs.data || []).forEach((r) => { cnt[r.paper_id] = (cnt[r.paper_id] || 0) + 1; });
  // পেইড/ফ্রি: প্রশ্নপত্র বা তার কোনো ফোল্ডার "পেইড + কোর্সযুক্ত" হলে লক
  const M = await me().catch(() => null), byId = Object.fromEntries(folders.map((f) => [f.id, f])), has = {}, best = {};
  const gate = (x) => { for (let n = x, g = 0; n && g < 15; n = byId[n.parent_id || n.folder_id], g++) if (n.is_free === false && n.course_id) return n; return null; };
  const needCourses = [...new Set([...papers, ...folders].map((x) => gate(x)?.course_id).filter(Boolean))];
  if (M) {
    await Promise.all(needCourses.map(async (c) => { has[c] = !!(await sb.rpc("has_access", { p_course: c })).data; }));
    try { (await sb.from("qb_attempts").select("paper_id,score,total").eq("user_id", M.user.id)).data?.forEach((a) => { const pc = a.total ? a.score / a.total : 0; if (!(a.paper_id in best) || pc > best[a.paper_id]) best[a.paper_id] = pc; }); } catch (e) { /* ignore */ }
  }
  const lockOf = (x) => { const g = gate(x); return g && !has[g.course_id] ? g.course_id : null; };
  const badge = (x) => { const g = gate(x); return g ? (has[g.course_id] ? '<span class="qbd ok">🔓 আনলকড</span>' : '<span class="qbd pd">🔒 পেইড</span>') : '<span class="qbd fr">🔓 ফ্রি</span>'; };
  const WC = { job: ["#1e40af,#2563eb,#60a5fa", "#2563eb"], university: ["#5b21b6,#7c3aed,#c084fc", "#7c3aed"], nursing: ["#065f46,#059669,#34d399", "#059669"] };
  const wg = (k) => `linear-gradient(135deg,${(WC[k] || WC.university)[0]})`;
  const kids = (id, w) => folders.filter((x) => (id ? x.parent_id === id : !x.parent_id && x.wing === w));
  const papersIn = (id) => papers.filter((x) => x.folder_id === id);
  const deep = (id) => { const ks = folders.filter((x) => x.parent_id === id); return { f: ks.length + ks.reduce((a, k) => a + deep(k.id).f, 0), p: papersIn(id).length + ks.reduce((a, k) => a + deep(k.id).p, 0) }; };
  const wingTot = (w) => { const ks = kids(null, w), t = ks.reduce((a, k) => { const d = deep(k.id); return { f: a.f + 1 + d.f, p: a.p + d.p }; }, { f: 0, p: 0 }); return t; };
  const crumbs = (...a) => `<p class="qcr">${a.map(([l, h]) => (h ? `<a href="${h}">${esc(l)}</a>` : `<b>${esc(l)}</b>`)).join(" › ")}</p>`;

  const paperCard = (x) => {
    const c = x.q_count ?? cnt[x.id] ?? 0, lk = lockOf(x), bs = best[x.id];
    return `<div class="qpc"><div class="qy"><b>${x.year ? bn(x.year).replace(/,/g, "") : "—"}</b><small>${esc(x.session || "সাল")}</small></div>
<div class="qpb"><b>${esc(x.title)} ${badge(x)}</b><span class="qm"><i>❓ ${bn(c)}টি প্রশ্ন</i><i>⏱ ${bn(x.duration_min || 0)} মিনিট</i>${x.full_marks ? `<i>🎯 ${bn(x.full_marks)} নম্বর</i>` : ""}${bs !== undefined ? `<i class="qbest">🏆 সেরা ${bn(Math.round(bs * 100))}%</i>` : ""}${Number(x.negative_mark) ? `<i>➖ ${bn(x.negative_mark)} নেগেটিভ</i>` : ""}</span></div>
<div class="qpa">${lk ? `<a class="btn o sm" href="qpaper.html?id=${x.id}&mode=read">👁 প্রিভিউ</a><a class="btn sm" href="course.html?id=${lk}">🔒 কোর্সে ভর্তি হয়ে আনলক করুন</a>` : c ? `<a class="btn o sm" href="qpaper.html?id=${x.id}&mode=read">📖 পড়ুন (উত্তরসহ)</a><a class="btn sm" href="qpaper.html?id=${x.id}&mode=practice">✍️ অনুশীলন</a><a class="btn g sm" href="qpaper.html?id=${x.id}&mode=read&pdf=1">📄 PDF</a><a class="btn g sm" href="qpaper.html?id=${x.id}&mode=read&pdf=1&ans=1">📄 উত্তরসহ PDF</a>` : '<span class="chip wait">শীঘ্রই আসছে</span>'}${url(x.pdf_url) ? `<a class="btn g sm" data-dl target="_blank" rel="noopener" href="${esc(x.pdf_url)}">📎 ফাইল</a>` : ""}</div></div>`;
  };
  const folderCard = (x) => { const d = deep(x.id), n = papersIn(x.id).length + d.p; return `<a class="quni" href="qbank.html?f=${x.id}" style="--g:${wg(x.wing)}"><span class="ql">${esc(x.icon || "📁")}</span><b>${esc(x.name)}</b>${badge(x)}<small>${d.f || papersIn(x.id).length ? `${d.f ? bn(d.f) + "টি ফোল্ডার · " : ""}${bn(n)}টি প্রশ্নপত্র` : "শীঘ্রই আসছে"}</small><i>খুলুন →</i></a>`; };
  const hero = (w, icon, t, sub) => `<div class="qhero" style="background:${wg(w)}"><span class="ql">${icon}</span><div><h3>${esc(t)}</h3><p>${sub}</p></div></div>`;
  const grid = (list) => (list.length ? `<div class="qug">${list.map(folderCard).join("")}</div>` : "");

  const F = param("f"), W = param("w");
  if (F) {
    const cur = folders.find((x) => x.id === F);
    if (!cur) { root.innerHTML = head("uni") + empty("ফোল্ডার পাওয়া যায়নি।", '<a class="btn" href="qbank.html">← প্রশ্নব্যাংক</a>'); return; }
    const path = []; for (let x = cur; x; x = folders.find((y) => y.id === x.parent_id)) path.unshift(x);
    const sub = kids(cur.id), ps = papersIn(cur.id), d = deep(cur.id);
    root.innerHTML = head("uni") + crumbs(["প্রশ্নব্যাংক", "qbank.html"], [WINGS[cur.wing]?.bn || cur.wing, "qbank.html?w=" + cur.wing], ...path.map((x, i) => [x.name, i < path.length - 1 ? "qbank.html?f=" + x.id : ""])) +
      hero(cur.wing, esc(cur.icon || "📁"), cur.name, `${d.f ? bn(d.f) + "টি ফোল্ডার · " : ""}${bn(d.p)}টি প্রশ্নপত্র${cur.description ? " · " + esc(cur.description) : ""}`) +
      (sub.length ? `<h3 class="qsec">📁 ফোল্ডার</h3>${grid(sub)}` : "") + (ps.length ? `<h3 class="qsec">📝 প্রশ্নপত্র</h3><div class="qplist">${ps.map(paperCard).join("")}</div>` : "") +
      (!sub.length && !ps.length ? empty("এই ফোল্ডারে এখনো কিছু যোগ হয়নি।", `<a class="btn" href="qbank.html?w=${cur.wing}">← ফিরে যান</a>`) : "");
    reveal(); return;
  }
  if (WINGS[W]) {
    const ks = kids(null, W), t = wingTot(W);
    root.innerHTML = head("uni") + crumbs(["প্রশ্নব্যাংক", "qbank.html"], [WINGS[W].bn]) + hero(W, WINGS[W].icon, WINGS[W].bn + " প্রশ্নব্যাংক", `${bn(t.f)}টি ফোল্ডার · ${bn(t.p)}টি প্রশ্নপত্র`) +
      (ks.length ? grid(ks) : empty("এই উইংয়ে এখনো ফোল্ডার যোগ হয়নি।", '<a class="btn" href="qbank.html">← সব উইং</a>'));
    reveal(); return;
  }
  root.innerHTML = head("uni") + `<div class="qwg">${Object.entries(WINGS).map(([k, w]) => { const t = wingTot(k); return `<a class="qw ${k}" href="qbank.html?w=${k}" style="--g:${wg(k)}"><span class="qwi">${w.icon}</span><h3>${w.bn}</h3><p>${bn(t.f)}টি ফোল্ডার · ${bn(t.p)}টি প্রশ্নপত্র</p><i>ফোল্ডার খুলুন →</i></a>`; }).join("")}</div>`;
  reveal();
})();
