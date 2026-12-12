(async () => {
  const root = $("#qb"), id = param("id"), mode0 = param("mode") === "practice" ? "practice" : "read";
  const bnum = (v) => bn(v).replace(/,/g, "");
  const fmt = (n) => bn(Math.round(n * 100) / 100);
  const back = '<a class="btn" href="qbank.html">← প্রশ্নব্যাংক</a>';
  if (!id) { root.innerHTML = empty("প্রশ্নপত্র পাওয়া যায়নি।", back); return; }

  const [pr, qr] = await Promise.all([
    sb.from("qb_papers").select("*").eq("id", id).maybeSingle(),
    sb.from("qb_questions").select("*").eq("paper_id", id).order("sort_order"),
  ]);
  const P = pr.data, Q = (qr.data || []).slice().sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  if (!P) { root.innerHTML = empty("প্রশ্নপত্র পাওয়া যায়নি বা এখনো প্রকাশিত হয়নি।", back); return; }
  // ফোল্ডারের শৃঙ্খল (উইং → ... → এই প্রশ্নপত্রের ফোল্ডার)
  const chain = []; { let fid = P.folder_id, guard = 0; while (fid && guard++ < 12) { const f = (await sb.from("qb_folders").select("*").eq("id", fid).maybeSingle()).data; if (!f) break; chain.unshift(f); fid = f.parent_id; } }
  const wing = chain[0]?.wing, folder = chain[chain.length - 1], pathText = [WINGS[wing]?.bn, ...chain.map((f) => f.name)].filter(Boolean).join(" › ");
  const M = await me().catch(() => null);
  const neg = Number(P.negative_mark) || 0;

  const crumbs = `<p class="qcr"><a href="qbank.html">প্রশ্নব্যাংক</a>${wing ? ` › <a href="qbank.html?w=${wing}">${esc(WINGS[wing]?.bn || wing)}</a>` : ""}${chain.map((f) => ` › <a href="qbank.html?f=${f.id}">${esc(f.name)}</a>`).join("")} › <b>${esc(P.title)}</b></p>`;
  const hero = (sub) => `<div class="qhero qh2"><span class="ql">${P.year ? bnum(P.year) : "📝"}</span><div><h3>${esc(P.title)}</h3><p>${chain.length ? esc(chain.map((f) => f.name).join(" › ")) + " · " : ""}${bn(Q.length)}টি প্রশ্ন · ${bn(P.duration_min || 0)} মিনিট${neg ? " · নেগেটিভ " + bn(neg) : ""}</p>${sub || ""}</div></div>`;
  const pdfBtns = `<button type="button" class="btn g sm" data-pdf="0">📄 প্রশ্নপত্র PDF</button><button type="button" class="btn g sm" data-pdf="1">📄 উত্তরসহ PDF</button>`;
  const doPdf = (ans) => { if (!Q.length) return toast("প্রশ্ন নেই", true); paperPdf(P, Q, { answers: !!ans, path: pathText }); };
  const files = `${pdfBtns}${url(P.pdf_url) ? `<a class="btn g sm" target="_blank" rel="noopener" href="${esc(P.pdf_url)}">📄 প্রশ্নের PDF</a>` : ""}${url(P.solution_url) ? `<a class="btn g sm" target="_blank" rel="noopener" href="${esc(P.solution_url)}">✅ সমাধান PDF</a>` : ""}`;
  const switcher = (m) => `<div class="qtabs sm"><a class="${m === "read" ? "on" : ""}" href="qpaper.html?id=${id}&mode=read">📖 পড়ুন (উত্তরসহ)</a><a class="${m === "practice" ? "on" : ""}" href="qpaper.html?id=${id}&mode=practice">✍️ অনুশীলন</a></div>`;
  if (!Q.length) { root.innerHTML = crumbs + hero() + empty("এই প্রশ্নপত্রে এখনো প্রশ্ন যোগ হয়নি।", back); return; }
  const opts = (q) => (Array.isArray(q.options) ? q.options : []);
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-pdf]"); if (b) doPdf(b.dataset.pdf === "1"); });
  if (param("pdf")) setTimeout(() => { if (document.body.contains(root)) doPdf(param("ans") === "1"); }, 700);

  // ================= পড়ুন মোড =================
  if (mode0 === "read") {
    const card = (q, i) => `<article class="qq" id="q${i}"><div class="qqh"><span class="qno">${bn(i + 1)}</span>${q.subject ? `<span class="chip">${esc(q.subject)}</span>` : ""}</div><h4>${esc(q.question)}</h4>
<ul class="qo">${opts(q).map((o, k) => `<li class="${k === q.answer ? "ok" : ""}"><b>${LETTER[k] || k + 1}</b><span>${esc(o)}</span>${k === q.answer ? "<i>✔ সঠিক উত্তর</i>" : ""}</li>`).join("")}</ul>
${q.explanation ? `<div class="qe"><b>💡 ব্যাখ্যা</b><p>${esc(q.explanation)}</p></div>` : ""}</article>`;
    root.innerHTML = crumbs + hero(`<div class="row-btns" style="margin-top:8px">${files}</div>`) + switcher("read") +
      `<div class="qjump"><div class="qj-t"><b id="qprog">১ / ${bn(Q.length)}</b><span class="qpbar"><i id="qpi" style="width:0"></i></span><a class="btn sm" href="qpaper.html?id=${id}&mode=practice">✍️ অনুশীলন</a></div><div class="qpal" id="qpal">${Q.map((_, i) => `<button type="button" data-j="${i}">${bn(i + 1)}</button>`).join("")}</div></div>
<div class="qlist">${Q.map(card).join("")}</div>`;
    $("#qpal").onclick = (e) => { const b = e.target.closest("[data-j]"); if (b) $("#q" + b.dataset.j).scrollIntoView({ behavior: "smooth", block: "center" }); };
    const cards = $$(".qq"), pals = $$("#qpal button");
    const onScroll = () => {
      if (!document.body.contains(root)) return removeEventListener("scroll", onScroll);
      let cur = 0; cards.forEach((c, i) => { if (c.getBoundingClientRect().top < innerHeight * 0.4) cur = i; });
      $("#qprog").textContent = `${bn(cur + 1)} / ${bn(Q.length)}`; $("#qpi").style.width = ((cur + 1) / Q.length * 100) + "%";
      pals.forEach((b, i) => b.classList.toggle("on", i === cur));
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    return;
  }

  // ================= অনুশীলন মোড =================
  let st = { phase: "start", i: 0, ans: {}, exam: false, left: 0, timer: null, saved: false };
  const stop = () => { clearInterval(st.timer); st.timer = null; };
  (window.__leave = window.__leave || []).push(stop);
  const tally = () => {
    let c = 0, w = 0, s = 0;
    Q.forEach((q, i) => { const a = st.ans[i]; if (a === undefined) s++; else if (a === q.answer) c++; else w++; });
    return { c, w, s, score: c - w * neg };
  };
  const startView = () => {
    root.innerHTML = crumbs + hero(`<div class="row-btns" style="margin-top:8px">${files}</div>`) + switcher("practice") + `<div class="qstart card">
<h3>অনুশীলন শুরু করুন</h3><p>প্রতিটি প্রশ্নে উত্তর বাছলেই সঙ্গে সঙ্গে সঠিক/ভুল দেখা যাবে, সাথে ব্যাখ্যা।</p>
<label class="ck qtog"><input type="checkbox" id="qex"> ⏱ টাইমার সহ পরীক্ষা মোড <small>(${bn(P.duration_min || 0)} মিনিট, শেষে একসাথে ফল${neg ? ", ভুলে " + bn(neg) + " নম্বর কাটা" : ""})</small></label>
<div class="row-btns" style="margin-top:14px"><button class="btn" id="qgo">শুরু করুন →</button><a class="btn g" href="qpaper.html?id=${id}&mode=read">📖 আগে উত্তরসহ পড়ুন</a></div>${M ? "" : '<p class="mute" style="margin-top:12px">লগইন করলে আপনার অনুশীলনের ফল প্রোফাইলে জমা থাকবে।</p>'}</div>`;
    $("#qgo").onclick = () => {
      st = { phase: "run", i: 0, ans: {}, exam: $("#qex").checked, left: (P.duration_min || 60) * 60, timer: null, saved: false };
      if (st.exam) st.timer = setInterval(() => {
        if (!document.body.contains(root)) return stop();
        st.left--; const t = $("#qtime"); if (t) { t.textContent = clock(); t.classList.toggle("lo", st.left < 60); }
        if (st.left <= 0) finish();
      }, 1000);
      run();
    };
  };
  const clock = () => { const m = Math.floor(Math.max(0, st.left) / 60), s = Math.max(0, st.left) % 60; return bnum(m).padStart(2, "০") + ":" + bnum(s).padStart(2, "০"); };
  const run = () => {
    const q = Q[st.i], a = st.ans[st.i], shown = !st.exam && a !== undefined, t = tally();
    const optHtml = opts(q).map((o, k) => {
      let cls = "";
      if (shown) cls = k === q.answer ? "ok" : k === a ? "bad" : "";
      else if (st.exam && a === k) cls = "pick";
      return `<li><button type="button" class="qopt ${cls}" data-o="${k}" ${shown ? "disabled" : ""}><b>${LETTER[k] || k + 1}</b><span>${esc(o)}</span>${shown && k === q.answer ? "<i>✔</i>" : shown && k === a ? "<i>✘</i>" : ""}</button></li>`;
    }).join("");
    root.innerHTML = crumbs + `<div class="qrun"><div class="qbar"><span class="qpbar"><i style="width:${(st.i + 1) / Q.length * 100}%"></i></span><b>${bn(st.i + 1)} / ${bn(Q.length)}</b>${st.exam ? `<span class="qtime" id="qtime">${clock()}</span>` : `<span class="qscore">✔ ${bn(t.c)} · ✘ ${bn(t.w)}</span>`}</div>
<article class="qq big"><div class="qqh"><span class="qno">${bn(st.i + 1)}</span>${q.subject ? `<span class="chip">${esc(q.subject)}</span>` : ""}</div><h4>${esc(q.question)}</h4><ul class="qo pr">${optHtml}</ul>
${shown ? `<div class="qfb ${a === q.answer ? "ok" : "bad"}">${a === q.answer ? "🎉 সঠিক উত্তর!" : `❌ ভুল। সঠিক উত্তর: <b>${LETTER[q.answer] || q.answer + 1}) ${esc(opts(q)[q.answer] || "")}</b>`}</div>${q.explanation ? `<div class="qe"><b>💡 ব্যাখ্যা</b><p>${esc(q.explanation)}</p></div>` : ""}` : ""}</article>
<div class="qnav"><button class="btn g" id="qprev" ${st.i ? "" : "disabled"}>← আগের</button>${st.i < Q.length - 1 ? '<button class="btn" id="qnext">পরের →</button>' : '<button class="btn" id="qfin">ফল দেখুন ✓</button>'}</div>
<div class="qpal pal2" id="qpal">${Q.map((z, i) => { const x = st.ans[i]; const c = i === st.i ? "cur" : x === undefined ? "" : st.exam ? "done" : x === z.answer ? "ok" : "bad"; return `<button type="button" class="${c}" data-j="${i}">${bn(i + 1)}</button>`; }).join("")}</div>
<p style="text-align:center"><button class="btn g sm" id="qend">${st.exam ? "পরীক্ষা জমা দিন" : "এখনই শেষ করুন"}</button></p></div>`;
    $$(".qopt").forEach((b) => b.onclick = () => { st.ans[st.i] = +b.dataset.o; run(); });
    $("#qpal").onclick = (e) => { const b = e.target.closest("[data-j]"); if (b) { st.i = +b.dataset.j; run(); } };
    if ($("#qprev")) $("#qprev").onclick = () => { st.i--; run(); scrollTo({ top: 0, behavior: "smooth" }); };
    if ($("#qnext")) $("#qnext").onclick = () => { st.i++; run(); scrollTo({ top: 0, behavior: "smooth" }); };
    if ($("#qfin")) $("#qfin").onclick = () => finish(true);
    $("#qend").onclick = () => finish(true);
  };
  const finish = async (ask) => {
    if (ask === true && tally().s && !confirm(`${bn(tally().s)}টি প্রশ্নের উত্তর দেওয়া হয়নি। শেষ করবেন?`)) return;
    stop(); const t = tally(), pct = Math.round(t.c / Q.length * 100);
    const wrongs = Q.map((q, i) => [q, i]).filter(([q, i]) => st.ans[i] !== undefined && st.ans[i] !== q.answer), skipped = Q.map((q, i) => [q, i]).filter(([, i]) => st.ans[i] === undefined);
    const rev = ([q, i]) => `<article class="qq"><div class="qqh"><span class="qno">${bn(i + 1)}</span>${q.subject ? `<span class="chip">${esc(q.subject)}</span>` : ""}</div><h4>${esc(q.question)}</h4><ul class="qo">${opts(q).map((o, k) => `<li class="${k === q.answer ? "ok" : k === st.ans[i] ? "bad" : ""}"><b>${LETTER[k] || k + 1}</b><span>${esc(o)}</span>${k === q.answer ? "<i>✔ সঠিক</i>" : k === st.ans[i] ? "<i>✘ আপনার উত্তর</i>" : ""}</li>`).join("")}</ul>${q.explanation ? `<div class="qe"><b>💡 ব্যাখ্যা</b><p>${esc(q.explanation)}</p></div>` : ""}</article>`;
    root.innerHTML = crumbs + `<div class="qres"><div class="qring" style="--p:${pct}"><b>${bn(pct)}%</b><small>সঠিক</small></div><div><h3>${pct >= 70 ? "চমৎকার! 🎉" : pct >= 40 ? "ভালো চেষ্টা 👍" : "আরেকটু অনুশীলন দরকার 💪"}</h3><p>স্কোর: <b>${fmt(t.score)}</b> / ${bn(Q.length)}${neg ? ` (ভুলে ${bn(neg)} করে কাটা)` : ""}</p>
<div class="qchips"><span class="chip ok">✔ সঠিক ${bn(t.c)}</span><span class="chip bad">✘ ভুল ${bn(t.w)}</span><span class="chip wait">⏭ বাদ ${bn(t.s)}</span></div>
<div class="row-btns" style="margin-top:12px"><button class="btn" id="qre">🔁 আবার অনুশীলন</button><a class="btn o" href="qpaper.html?id=${id}&mode=read">📖 সব উত্তর দেখুন</a>${folder ? `<a class="btn g" href="qbank.html?f=${folder.id}">অন্য প্রশ্নপত্র</a>` : ""}</div><p class="mute" id="qsv" style="margin-top:8px">${M ? "ফল সেভ হচ্ছে..." : "লগইন করলে ফল প্রোফাইলে জমা থাকত।"}</p></div></div>
${wrongs.length ? `<h3 class="qsec">❌ ভুল উত্তরগুলো (${bn(wrongs.length)})</h3><div class="qlist">${wrongs.map(rev).join("")}</div>` : ""}${skipped.length ? `<h3 class="qsec">⏭ উত্তর দেননি (${bn(skipped.length)})</h3><div class="qlist">${skipped.map(rev).join("")}</div>` : ""}`;
    $("#qre").onclick = () => { startView(); scrollTo({ top: 0, behavior: "smooth" }); };
    scrollTo({ top: 0, behavior: "smooth" });
    if (M && !st.saved) {
      st.saved = true;
      try {
        const r = await sb.from("qb_attempts").insert({ user_id: M.user.id, paper_id: id, mode: st.exam ? "exam" : "practice", correct: t.c, wrong: t.w, skipped: t.s, total: Q.length, score: t.score, answers: st.ans });
        const el = $("#qsv"); if (el) el.textContent = r.error ? "" : "✅ ফল প্রোফাইলের প্রশ্নব্যাংক ট্যাবে সেভ হয়েছে।";
      } catch (e) { const el = $("#qsv"); if (el) el.textContent = ""; }
    }
  };
  startView();
})();
