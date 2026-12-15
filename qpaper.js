(async () => {
  const root = $("#qb"), id = param("id"), mode0 = param("mode") === "practice" ? "practice" : "read";
  const bnum = (v) => bn(v).replace(/,/g, "");
  const fmt = (n) => bn(Math.round(n * 100) / 100);
  const back = '<a class="btn" href="qbank.html">← প্রশ্নব্যাংক</a>';
  if (!id) { root.innerHTML = empty("প্রশ্নপত্র পাওয়া যায়নি।", back); return; }

  const pr = await sb.from("qb_papers").select("*").eq("id", id).maybeSingle();
  const P = pr.data;
  if (!P) { root.innerHTML = empty("প্রশ্নপত্র পাওয়া যায়নি বা এখনো প্রকাশিত হয়নি।", back); return; }
  // ফোল্ডারের শৃঙ্খল (উইং → ... → এই প্রশ্নপত্রের ফোল্ডার)
  const chain = []; { let fid = P.folder_id, guard = 0; while (fid && guard++ < 12) { const f = (await sb.from("qb_folders").select("*").eq("id", fid).maybeSingle()).data; if (!f) break; chain.unshift(f); fid = f.parent_id; } }
  const M = await me().catch(() => null);
  // কোন কোর্স দরকার (পেইড + কোর্সযুক্ত প্রথম নোড)
  const gateNode = [P, ...[...chain].reverse()].find((n) => n.is_free === false && n.course_id), gateCourse = gateNode?.course_id || "";
  const can = (await sb.rpc("qb_can_read", { p_paper: id })).data;
  const locked = !!gateCourse && can === false;
  const qr = locked ? { data: [] } : await sb.from("qb_questions").select("*").eq("paper_id", id).order("sort_order");
  const Q0 = (qr.data || []).slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  // বিষয় ধরে সাজানো (প্রথম আসার ক্রমে) — প্রতি বিষয়ে প্রশ্ন নম্বর ১ থেকে শুরু
  const sKey = (q) => q.subject || "", sOrder = [...new Set(Q0.map(sKey))];
  const Q = sOrder.flatMap((k) => Q0.filter((q) => sKey(q) === k)), hasSub = Q.some((q) => q.subject);
  const NUM = [], cnt = {}; Q.forEach((q, i) => { const k = sKey(q); cnt[k] = (cnt[k] || 0) + 1; NUM[i] = cnt[k]; });
  const SC = ["#4f46e5", "#0891b2", "#059669", "#d97706", "#db2777", "#7c3aed", "#2563eb", "#dc2626"], sName = (k) => k || "সাধারণ", sCol = (k) => SC[sOrder.indexOf(k) % SC.length];
  const secHead = (k) => `<h3 class="qsec-h" style="--c:${sCol(k)}"><span>${esc(sName(k))}</span><small>${bn(cnt[k] || 0)}টি প্রশ্ন</small></h3>`;
  const total = Q.length || P.q_count || 0;
  const wing = chain[0]?.wing, folder = chain[chain.length - 1], pathText = [WINGS[wing]?.bn, ...chain.map((f) => f.name)].filter(Boolean).join(" › ");
  const neg = Number(P.negative_mark) || 0, opts = (q) => (Array.isArray(q.options) ? q.options : []);
  const fullMarks = P.full_marks || total;
  const subjects = [...new Set(Q.map((q) => q.subject).filter(Boolean))];
  const bmKey = "qbm_" + id, LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } } };
  let bm = new Set(LS.get(bmKey, []));
  const toggleBm = (i) => { bm.has(i) ? bm.delete(i) : bm.add(i); LS.set(bmKey, [...bm]); };

  const crumbs = `<p class="qcr"><a href="qbank.html">প্রশ্নব্যাংক</a>${wing ? ` › <a href="qbank.html?w=${wing}">${esc(WINGS[wing]?.bn || wing)}</a>` : ""}${chain.map((f) => ` › <a href="qbank.html?f=${f.id}">${esc(f.name)}</a>`).join("")} › <b>${esc(P.title)}</b></p>`;
  const accessChip = gateCourse ? (locked ? '<span class="qbd pd">🔒 পেইড</span>' : '<span class="qbd ok">🔓 আনলকড</span>') : '<span class="qbd fr">🔓 ফ্রি</span>';
  // প্রশ্নপত্রের শিট-হেডার: লোগো + ক্রেডিট + নাম + মেটা
  const sheetHead = (extra) => `<header class="qsh"><div class="qsh-top"><span class="qlg">প</span><span class="qwm">পল্টন’স <em>একাডেমি</em></span><span class="qcredit">প্রস্তুতকারক: পল্টন’স একাডেমি</span></div>
<div class="qsh-body">${chain.length ? `<div class="qpath">${chain.map((f) => `<span>${esc(f.icon || "📁")} ${esc(f.name)}</span>`).join("")}</div>` : ""}<h1>${esc(P.title)} ${accessChip}</h1>
<div class="qmeta">${P.year ? `<span><small>সাল</small><b>${bnum(P.year)}</b></span>` : ""}${P.session ? `<span><small>সেশন</small><b>${esc(P.session)}</b></span>` : ""}<span><small>সময়</small><b>${bn(P.duration_min || 0)} মিনিট</b></span><span><small>পূর্ণমান</small><b>${bn(fullMarks)}</b></span><span><small>নেগেটিভ মার্ক</small><b>${neg ? bn(neg) : "নেই"}</b></span><span><small>প্রশ্ন সংখ্যা</small><b>${bn(total)}টি</b></span></div>${extra || ""}</div></header>`;
  const doPdf = (ans) => { if (!Q.length) return toast("প্রশ্ন নেই", true); pdfGate(() => paperPdf(P, Q, { answers: !!ans, path: pathText })); };
  const files = `<button type="button" class="btn g sm" data-pdf="0">📄 প্রশ্নপত্র PDF</button><button type="button" class="btn g sm" data-pdf="1">📄 উত্তরসহ PDF</button>${url(P.pdf_url) ? `<a class="btn g sm" data-dl target="_blank" rel="noopener" href="${esc(P.pdf_url)}">📎 মূল PDF</a>` : ""}${url(P.solution_url) ? `<a class="btn g sm" data-dl target="_blank" rel="noopener" href="${esc(P.solution_url)}">✅ সমাধান PDF</a>` : ""}`;
  const switcher = (m) => `<div class="qtabs sm"><a class="${m === "read" ? "on" : ""}" href="qpaper.html?id=${id}&mode=read">📖 পড়ুন</a><a class="${m === "practice" ? "on" : ""}" href="qpaper.html?id=${id}&mode=practice">✍️ অনুশীলন ও পরীক্ষা</a></div>`;
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-pdf]"); if (b) doPdf(b.dataset.pdf === "1"); const d = e.target.closest("[data-dl]"); if (d) { e.preventDefault(); pdfGate(() => window.open(d.href, "_blank", "noopener")); } });
  setTimeout(() => $$(".row-btns").forEach((r) => { if (r.querySelector("[data-pdf]") && !r.querySelector(".pdsub")) { const sp = document.createElement("span"); sp.className = "pdsub chip"; sp.style.display = "none"; r.appendChild(sp); pdfStatusLine(sp).then(() => { if (sp.innerHTML) sp.style.display = ""; }); } }), 300);
  if (param("pdf") && !locked) setTimeout(() => { if (document.body.contains(root)) doPdf(param("ans") === "1"); }, 700);

  // ================= লকড =================
  if (locked) {
    const pv = (await sb.rpc("qb_paper_preview", { p_paper: id })).data || [];
    const goto = M ? `course.html?id=${gateCourse}` : `login.html?next=${encodeURIComponent("course.html?id=" + gateCourse)}`;
    root.innerHTML = crumbs + `<div class="qsheet">${sheetHead(`<div class="row-btns" style="margin-top:12px">${url(P.pdf_url) ? "" : ""}</div>`)}
<div class="qlk-wrap"><div class="qlk-pv">${pv.map((q, i) => `<article class="qq"><div class="qqh"><span class="qno">${bn(i + 1)}</span>${q.subject ? `<span class="chip">${esc(q.subject)}</span>` : ""}</div><h4>${esc(q.question)}</h4><ul class="qo">${(q.options || []).map((o, k) => `<li><b>${LETTER[k] || k + 1}</b><span>${esc(o)}</span></li>`).join("")}</ul></article>`).join("") || '<article class="qq"><h4>প্রশ্নের নমুনা</h4><ul class="qo"><li><b>ক</b><span>অপশন ১</span></li><li><b>খ</b><span>অপশন ২</span></li></ul></article>'}</div>
<div class="qlk"><span class="qlk-i">🔒</span><h3>এই প্রশ্নপত্রটি পেইড</h3><p>${bn(total)}টি প্রশ্ন উত্তর ও ব্যাখ্যাসহ পড়তে এবং অনুশীলন করতে কোর্সে ভর্তি হোন।</p><a class="btn o" href="${goto}">${M ? "কোর্স দেখুন ও ভর্তি হন →" : "লগইন করে কোর্স দেখুন →"}</a></div></div></div>`;
    return;
  }
  if (!Q.length) { root.innerHTML = crumbs + `<div class="qsheet">${sheetHead()}</div>` + empty("এই প্রশ্নপত্রে এখনো প্রশ্ন যোগ হয়নি।", back); return; }

  // ================= পড়ুন মোড =================
  if (mode0 === "read") {
    let showAll = true, only = "", bmOnly = false; const per = new Map();
    const shown = (i) => (per.has(i) ? per.get(i) : showAll);
    const card = (q, i) => { const on = shown(i); return `<article class="qq ${bm.has(i) ? "bk" : ""}" id="q${i}" data-i="${i}"><div class="qqh"><span class="qno">${bn(NUM[i])}</span>${q.subject ? `<span class="chip">${esc(q.subject)}</span>` : ""}<span class="qtools"><button type="button" class="qbtn" data-bk="${i}" aria-label="বুকমার্ক" title="বুকমার্ক">${bm.has(i) ? "★" : "☆"}</button><button type="button" class="qbtn txt" data-sa="${i}">${on ? "🙈 লুকান" : "👁 উত্তর"}</button></span></div><h4>${esc(q.question)}</h4>
<ul class="qo">${opts(q).map((o, k) => `<li class="${on && k === q.answer ? "ok" : ""}"><b>${LETTER[k] || k + 1}</b><span>${esc(o)}</span>${on && k === q.answer ? "<i>✔ সঠিক উত্তর</i>" : ""}</li>`).join("")}</ul>
${on && q.explanation ? `<div class="qe"><b>💡 ব্যাখ্যা</b><p>${esc(q.explanation)}</p></div>` : ""}</article>`; };
    const visible = () => Q.map((q, i) => i).filter((i) => (!only || Q[i].subject === only) && (!bmOnly || bm.has(i)));
    const tool = () => `<div class="qtool"><label class="qsw"><input type="checkbox" id="qall" ${showAll ? "checked" : ""}><i></i><span>উত্তর দেখান</span></label><button type="button" class="qchip ${bmOnly ? "on" : ""}" id="qbo">★ বুকমার্ক (${bn(bm.size)})</button>${subjects.length ? `<span class="qsubs"><button type="button" class="qchip ${only ? "" : "on"}" data-s="">সব বিষয়</button>${subjects.map((s) => `<button type="button" class="qchip ${only === s ? "on" : ""}" data-s="${esc(s)}">${esc(s)}</button>`).join("")}</span>` : ""}</div>`;
    const paint = () => {
      const v = visible();
      $("#qtool").innerHTML = tool();
      let lk = null; $("#qlist").innerHTML = v.length ? v.map((i) => { const k = sKey(Q[i]), h = hasSub && k !== lk ? secHead(k) : ""; lk = k; return h + card(Q[i], i); }).join("") : empty(bmOnly ? "কোনো প্রশ্ন বুকমার্ক করা নেই।" : "এই বিষয়ে প্রশ্ন নেই।");
      let pk = null; $("#qpal").innerHTML = v.map((i) => { const k = sKey(Q[i]), h = hasSub && k !== pk ? `<span class="qpg" style="--c:${sCol(k)}">${esc(sName(k))}</span>` : ""; pk = k; return h + `<button type="button" data-j="${i}" class="${bm.has(i) ? "bk" : ""}">${bn(NUM[i])}</button>`; }).join("");
      cards = $$(".qq"); pals = $$("#qpal button"); onScroll();
    };
    let cards = [], pals = [];
    root.innerHTML = crumbs + `<div class="qsheet">${sheetHead(`<div class="row-btns" style="margin-top:14px">${files}</div>`)}</div>${switcher("read")}
<div class="qjump"><div class="qj-t"><b id="qprog"></b><span class="qpbar"><i id="qpi" style="width:0"></i></span><a class="btn sm" href="qpaper.html?id=${id}&mode=practice">✍️ অনুশীলন</a></div><div class="qpal" id="qpal"></div></div>
<div id="qtool"></div><div class="qlist" id="qlist"></div>`;
    root.onclick = (e) => {
      const j = e.target.closest("[data-j]"), b = e.target.closest("[data-bk]"), s = e.target.closest("[data-sa]"), sb2 = e.target.closest("[data-s]");
      if (j) return $("#q" + j.dataset.j)?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (b) { toggleBm(+b.dataset.bk); return paint(); }
      if (s) { const i = +s.dataset.sa; per.set(i, !shown(i)); const el = $("#q" + i); el.outerHTML = card(Q[i], i); return; }
      if (sb2) { only = sb2.dataset.s; return paint(); }
      if (e.target.closest("#qbo")) { bmOnly = !bmOnly; return paint(); }
    };
    root.onchange = (e) => { if (e.target.id === "qall") { showAll = e.target.checked; per.clear(); paint(); } };
    function onScroll() {
      if (!document.body.contains(root)) return removeEventListener("scroll", onScroll);
      if (!cards.length) { $("#qprog").textContent = "০ / ০"; return; }
      let cur = 0; cards.forEach((c, i) => { if (c.getBoundingClientRect().top < innerHeight * 0.4) cur = i; });
      $("#qprog").textContent = `${bn(cur + 1)} / ${bn(cards.length)}`; $("#qpi").style.width = ((cur + 1) / cards.length * 100) + "%";
      pals.forEach((b, i) => b.classList.toggle("on", i === cur));
    }
    addEventListener("scroll", onScroll, { passive: true }); paint();
    return;
  }

  // ================= অনুশীলন / পরীক্ষা মোড =================
  let st = { phase: "start", i: 0, list: [], ans: {}, exam: false, left: 0, timer: null, saved: false };
  const stop = () => { clearInterval(st.timer); st.timer = null; };
  (window.__leave = window.__leave || []).push(stop);
  const tally = () => {
    let c = 0, w = 0, s = 0;
    st.list.forEach((qi) => { const a = st.ans[qi]; if (a === undefined) s++; else if (a === Q[qi].answer) c++; else w++; });
    return { c, w, s, score: c - w * neg };
  };
  let pick = { subj: "", bm: false };
  const startView = () => {
    const n = (pick.subj ? Q.filter((q) => q.subject === pick.subj) : Q).length;
    root.innerHTML = crumbs + `<div class="qsheet">${sheetHead(`<div class="row-btns" style="margin-top:14px">${files}</div>`)}</div>${switcher("practice")}<div class="qstart card">
<h3>কীভাবে দিতে চান?</h3>
<div class="qmodes"><label class="qmode"><input type="radio" name="qm" value="p" ${param("exam") ? "" : "checked"}><span><b>✍️ অনুশীলন</b><small>উত্তর বাছলেই সঙ্গে সঙ্গে সঠিক/ভুল ও ব্যাখ্যা দেখা যাবে</small></span></label><label class="qmode"><input type="radio" name="qm" value="e" ${param("exam") ? "checked" : ""}><span><b>⏱ পরীক্ষা মোড</b><small>${bn(P.duration_min || 0)} মিনিটের টাইমার, শেষে একসাথে ফল${neg ? ", ভুলে " + bn(neg) + " নম্বর কাটা" : ""}</small></span></label></div>
${subjects.length ? `<p class="qlabel">বিষয় বাছুন</p><div class="qsubs"><button type="button" class="qchip ${pick.subj ? "" : "on"}" data-ps="">সব বিষয়</button>${subjects.map((s) => `<button type="button" class="qchip ${pick.subj === s ? "on" : ""}" data-ps="${esc(s)}">${esc(s)}</button>`).join("")}</div>` : ""}
${bm.size ? `<label class="ck qtog"><input type="checkbox" id="qbm" ${pick.bm ? "checked" : ""}> ★ শুধু বুকমার্ক করা ${bn(bm.size)}টি প্রশ্ন</label>` : ""}
<div class="row-btns" style="margin-top:14px"><button class="btn" id="qgo">শুরু করুন (${bn(pick.bm ? bm.size : n)}টি প্রশ্ন) →</button><a class="btn g" href="qpaper.html?id=${id}&mode=read">📖 আগে উত্তরসহ পড়ুন</a></div>${M ? "" : '<p class="mute" style="margin-top:12px">লগইন করলে আপনার অনুশীলনের ফল প্রোফাইলে জমা থাকবে।</p>'}</div>`;
    root.onclick = (e) => { const b = e.target.closest("[data-ps]"); if (b) { pick.subj = b.dataset.ps; pick.bm = false; startView(); } };
    if ($("#qbm")) $("#qbm").onchange = (e) => { pick.bm = e.target.checked; startView(); };
    $("#qgo").onclick = () => {
      const list = Q.map((q, i) => i).filter((i) => (pick.bm ? bm.has(i) : !pick.subj || Q[i].subject === pick.subj));
      if (!list.length) return toast("কোনো প্রশ্ন নেই", true);
      const exam = $$("input[name=qm]").find((r) => r.checked).value === "e";
      st = { phase: "run", i: 0, list, ans: {}, exam, left: Math.max(1, Math.round((P.duration_min || 60) * 60 * list.length / Q.length)), timer: null, saved: false };
      if (exam) st.timer = setInterval(() => {
        if (!document.body.contains(root)) return stop();
        st.left--; const t = $("#qtime"); if (t) { t.textContent = clock(); t.classList.toggle("lo", st.left < 60); }
        if (st.left <= 0) finish();
      }, 1000);
      run();
    };
  };
  const clock = () => { const m = Math.floor(Math.max(0, st.left) / 60), s = Math.max(0, st.left) % 60; return bnum(m).padStart(2, "০") + ":" + bnum(s).padStart(2, "০"); };
  const run = () => {
    const qi = st.list[st.i], q = Q[qi], a = st.ans[qi], shown = !st.exam && a !== undefined, t = tally(), N = st.list.length;
    const optHtml = opts(q).map((o, k) => {
      let cls = "";
      if (shown) cls = k === q.answer ? "ok" : k === a ? "bad" : "";
      else if (st.exam && a === k) cls = "pick";
      return `<li><button type="button" class="qopt ${cls}" data-o="${k}" ${shown ? "disabled" : ""}><b>${LETTER[k] || k + 1}</b><span>${esc(o)}</span>${shown && k === q.answer ? "<i>✔</i>" : shown && k === a ? "<i>✘</i>" : ""}</button></li>`;
    }).join("");
    root.innerHTML = crumbs + `<div class="qrun"><div class="qbar"><span class="qpbar"><i style="width:${(st.i + 1) / N * 100}%"></i></span><b>${bn(st.i + 1)} / ${bn(N)}</b>${st.exam ? `<span class="qtime" id="qtime">${clock()}</span>` : `<span class="qscore">✔ ${bn(t.c)} · ✘ ${bn(t.w)}</span>`}</div>
<article class="qq big"><div class="qqh"><span class="qno">${bn(NUM[qi])}</span>${q.subject ? `<span class="chip">${esc(q.subject)}</span>` : ""}<span class="qtools"><button type="button" class="qbtn" id="qbk" aria-label="বুকমার্ক">${bm.has(qi) ? "★" : "☆"}</button></span></div><h4>${esc(q.question)}</h4><ul class="qo pr">${optHtml}</ul>
${shown ? `<div class="qfb ${a === q.answer ? "ok" : "bad"}">${a === q.answer ? "🎉 সঠিক উত্তর!" : `❌ ভুল। সঠিক উত্তর: <b>${LETTER[q.answer] || q.answer + 1}) ${esc(opts(q)[q.answer] || "")}</b>`}</div>${q.explanation ? `<div class="qe"><b>💡 ব্যাখ্যা</b><p>${esc(q.explanation)}</p></div>` : ""}` : ""}</article>
<div class="qnav"><button class="btn g" id="qprev" ${st.i ? "" : "disabled"}>← আগের</button>${st.i < N - 1 ? '<button class="btn" id="qnext">পরের →</button>' : '<button class="btn" id="qfin">ফল দেখুন ✓</button>'}</div>
<div class="qpal pal2" id="qpal">${st.list.map((z, i) => { const x = st.ans[z]; const c = i === st.i ? "cur" : x === undefined ? "" : st.exam ? "done" : x === Q[z].answer ? "ok" : "bad"; return `<button type="button" class="${c}" data-j="${i}">${bn(NUM[z])}</button>`; }).join("")}</div>
<p style="text-align:center"><button class="btn g sm" id="qend">${st.exam ? "পরীক্ষা জমা দিন" : "এখনই শেষ করুন"}</button></p></div>`;
    root.onclick = null;
    $$(".qopt").forEach((b) => b.onclick = () => { st.ans[qi] = +b.dataset.o; run(); });
    $("#qbk").onclick = () => { toggleBm(qi); $("#qbk").textContent = bm.has(qi) ? "★" : "☆"; };
    $("#qpal").onclick = (e) => { const b = e.target.closest("[data-j]"); if (b) { st.i = +b.dataset.j; run(); } };
    if ($("#qprev")) $("#qprev").onclick = () => { st.i--; run(); scrollTo({ top: 0, behavior: "smooth" }); };
    if ($("#qnext")) $("#qnext").onclick = () => { st.i++; run(); scrollTo({ top: 0, behavior: "smooth" }); };
    if ($("#qfin")) $("#qfin").onclick = () => finish(true);
    $("#qend").onclick = () => finish(true);
  };
  const finish = async (ask) => {
    if (ask === true && tally().s && !confirm(`${bn(tally().s)}টি প্রশ্নের উত্তর দেওয়া হয়নি। শেষ করবেন?`)) return;
    stop(); const t = tally(), N = st.list.length, pct = Math.round(t.c / N * 100);
    const wrongs = st.list.filter((i) => st.ans[i] !== undefined && st.ans[i] !== Q[i].answer), skipped = st.list.filter((i) => st.ans[i] === undefined);
    const bySub = {}; st.list.forEach((i) => { const k = Q[i].subject || "সাধারণ"; const o = (bySub[k] = bySub[k] || { c: 0, w: 0, s: 0 }); const a = st.ans[i]; if (a === undefined) o.s++; else if (a === Q[i].answer) o.c++; else o.w++; });
    const subRows = Object.entries(bySub);
    const rev = (i) => { const q = Q[i]; return `<article class="qq"><div class="qqh"><span class="qno">${bn(NUM[i])}</span>${q.subject ? `<span class="chip">${esc(q.subject)}</span>` : ""}</div><h4>${esc(q.question)}</h4><ul class="qo">${opts(q).map((o, k) => `<li class="${k === q.answer ? "ok" : k === st.ans[i] ? "bad" : ""}"><b>${LETTER[k] || k + 1}</b><span>${esc(o)}</span>${k === q.answer ? "<i>✔ সঠিক</i>" : k === st.ans[i] ? "<i>✘ আপনার উত্তর</i>" : ""}</li>`).join("")}</ul>${q.explanation ? `<div class="qe"><b>💡 ব্যাখ্যা</b><p>${esc(q.explanation)}</p></div>` : ""}</article>`; };
    const shareText = `${P.title} — পল্টন’স একাডেমির প্রশ্নব্যাংকে আমি ${bn(N)}টির মধ্যে ${bn(t.c)}টি সঠিক (${bn(pct)}%) করেছি! 🎯`;
    root.innerHTML = crumbs + `<div class="qsheet qres-sheet">${sheetHead()}<div class="qres"><div class="qring" style="--p:${pct}"><b>${bn(pct)}%</b><small>সঠিক</small></div><div><h3>${pct >= 70 ? "চমৎকার! 🎉" : pct >= 40 ? "ভালো চেষ্টা 👍" : "আরেকটু অনুশীলন দরকার 💪"}</h3><p>স্কোর: <b>${fmt(t.score)}</b> / ${bn(N)}${neg ? ` (ভুলে ${bn(neg)} করে কাটা)` : ""}</p>
<div class="qchips"><span class="chip ok">✔ সঠিক ${bn(t.c)}</span><span class="chip bad">✘ ভুল ${bn(t.w)}</span><span class="chip wait">⏭ বাদ ${bn(t.s)}</span></div>
<div class="row-btns qno-print" style="margin-top:12px"><button class="btn" id="qre">🔁 আবার অনুশীলন</button><button class="btn o" id="qsh">📤 শেয়ার</button><button class="btn g" id="qpr">🖨 প্রিন্ট</button><a class="btn g" href="qpaper.html?id=${id}&mode=read">📖 সব উত্তর</a>${folder ? `<a class="btn g" href="qbank.html?f=${folder.id}">অন্য প্রশ্নপত্র</a>` : ""}</div><p class="mute" id="qsv" style="margin-top:8px">${M ? "ফল সেভ হচ্ছে..." : "লগইন করলে ফল প্রোফাইলে জমা থাকত।"}</p></div></div></div>
${subRows.length > 1 || (subRows[0] && subRows[0][0] !== "সাধারণ") ? `<h3 class="qsec">📊 বিষয়ভিত্তিক ফল</h3><div class="qsub-res">${subRows.map(([k, o]) => { const n = o.c + o.w + o.s, p = Math.round(o.c / n * 100); return `<div class="qsr"><span><b>${esc(k)}</b><small>${bn(o.c)}/${bn(n)} সঠিক</small></span><span class="qpbar"><i style="width:${p}%"></i></span><em>${bn(p)}%</em></div>`; }).join("")}</div>` : ""}
${wrongs.length ? `<h3 class="qsec">❌ ভুল উত্তরগুলো (${bn(wrongs.length)})</h3><div class="qlist">${wrongs.map(rev).join("")}</div>` : ""}${skipped.length ? `<h3 class="qsec">⏭ উত্তর দেননি (${bn(skipped.length)})</h3><div class="qlist">${skipped.map(rev).join("")}</div>` : ""}`;
    root.onclick = null;
    $("#qre").onclick = () => { startView(); scrollTo({ top: 0, behavior: "smooth" }); };
    $("#qpr").onclick = () => print();
    $("#qsh").onclick = async () => { const u = location.origin + location.pathname.replace(/[^/]*$/, "") + "qpaper.html?id=" + id; try { if (navigator.share) await navigator.share({ title: P.title, text: shareText, url: u }); else { await navigator.clipboard.writeText(shareText + "\n" + u); toast("শেয়ার লিংক কপি হয়েছে"); } } catch (e) { /* বাতিল */ } };
    scrollTo({ top: 0, behavior: "smooth" });
    if (M && !st.saved) {
      st.saved = true;
      try {
        const r = await sb.from("qb_attempts").insert({ user_id: M.user.id, paper_id: id, mode: st.exam ? "exam" : "practice", correct: t.c, wrong: t.w, skipped: t.s, total: N, score: t.score, answers: st.ans });
        const el = $("#qsv"); if (el) el.textContent = r.error ? "" : "✅ ফল প্রোফাইলের প্রশ্নব্যাংক ট্যাবে সেভ হয়েছে।";
      } catch (e) { const el = $("#qsv"); if (el) el.textContent = ""; }
    }
  };
  startView();
})();
