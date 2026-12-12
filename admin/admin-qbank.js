// প্রশ্নব্যাংক ফোল্ডার: উইং (জব/বিশ্ববিদ্যালয়/নার্সিং) → ফোল্ডার → সাব-ফোল্ডার (যত গভীরে খুশি) → প্রশ্নপত্র → MCQ পেস্ট
let qbS = { w: "", f: "", p: "" };
const QW = { job: ["💼", "জব প্রস্তুতি", "#2563eb"], university: ["🎓", "বিশ্ববিদ্যালয়", "#7c3aed"], nursing: ["🩺", "নার্সিং", "#059669"] };
V.qbuni = async () => {
  const t = ++turn;
  try {
    if (qbS.p) return await qbPaper(t);
    if (qbS.w || qbS.f) return await qbFolder(t);
    return await qbWings(t);
  } catch (e) { if (t === turn) pane().innerHTML = `<h1>📂 প্রশ্নব্যাংক ফোল্ডার</h1><div class="card"><p>লোড করা যায়নি: ${esc(e.message || e)}</p><p class="mute">টেবিল না থাকলে Supabase SQL Editor-এ <b>update-11.sql</b> তারপর <b>update-12.sql</b> একবার চালান।</p></div>`; }
};
const qbGo = (w, f, p) => { qbS = { w: w || "", f: f || "", p: p || "" }; V.qbuni(); };
const qbCrumb = (parts) => { const html = `<p class="crumbs">${parts.map(([l, s], i) => (s ? `<a href="#qbuni" data-i="${i}">${l}</a>` : `<b>${l}</b>`)).join(" › ")}</p>`; setTimeout(() => { const c = pane().querySelector(".crumbs"); if (c) c.onclick = (e) => { const a = e.target.closest("a[data-i]"); if (!a) return; e.preventDefault(); const s = parts[+a.dataset.i][1]; qbGo(s.w, s.f, s.p); }; }); return html; };
const qbFlag = (r, k) => `<button class="btn g sm" data-a="flag" data-id="${r.id}">${r[k] ? "✓ চালু" : "লুকানো"}</button>`;
const qbChain = (all, id) => { const c = []; for (let x = all.find((y) => y.id === id), n = 0; x && n < 15; x = all.find((y) => y.id === x.parent_id), n++) c.unshift(x); return c; };

// ১) তিনটি উইং
async function qbWings(t) {
  const [fs, ps] = await Promise.all([q(sb.from("qb_folders").select("id,parent_id,wing")), q(sb.from("qb_papers").select("id,folder_id"))]);
  if (t !== turn) return;
  pane().innerHTML = `<h1>📂 প্রশ্নব্যাংক ফোল্ডার</h1><p class="mute">উইং খুলুন → নতুন ফোল্ডার বানান (যেমন: ঢাকা বিশ্ববিদ্যালয়) → তার ভেতরে আবার ফোল্ডার (ক ইউনিট) → তার ভেতরে প্রশ্নপত্র (২০১০) ও MCQ পেস্ট। বানানো প্রতিটি ফোল্ডার শিক্ষার্থীদের কাছে নিজে থেকেই বাটন হয়ে দেখা যাবে।</p>
<div class="qbw">${Object.entries(QW).map(([k, [ic, n, c]]) => { const mine = fs.filter((f) => f.wing === k), pp = ps.filter((p) => mine.some((f) => f.id === p.folder_id)); return `<a href="#qbuni" class="qbwc" data-w="${k}" style="--c:${c}"><span>${ic}</span><b>${n}</b><small>${bn(mine.filter((f) => !f.parent_id).length)}টি ফোল্ডার · মোট ${bn(mine.length)}টি · ${bn(pp.length)}টি প্রশ্নপত্র</small><i>খুলুন →</i></a>`; }).join("")}</div>`;
  pane().querySelector(".qbw").onclick = (e) => { const a = e.target.closest("[data-w]"); if (a) { e.preventDefault(); qbGo(a.dataset.w); } };
}

// ২) উইংয়ের ভেতর বা কোনো ফোল্ডারের ভেতর
async function qbFolder(t) {
  const [all, papers, qs] = await Promise.all([q(sb.from("qb_folders").select("*").order("sort_order").order("created_at")), q(sb.from("qb_papers").select("*").order("year", { ascending: false }).order("sort_order")), q(sb.from("qb_questions").select("paper_id").limit(50000))]);
  if (t !== turn) return;
  const cur = qbS.f ? all.find((x) => x.id === qbS.f) : null;
  if (qbS.f && !cur) return qbGo(qbS.w);
  const wing = cur ? cur.wing : qbS.w, [wic, wnm, wcol] = QW[wing] || QW.university, chain = cur ? qbChain(all, cur.id) : [];
  const subs = all.filter((x) => (cur ? x.parent_id === cur.id : !x.parent_id && x.wing === wing)), here = cur ? papers.filter((p) => p.folder_id === cur.id) : [];
  const desc = (id) => all.filter((x) => x.parent_id === id).reduce((a, k) => a + 1 + desc(k.id), 0), pcount = (id) => papers.filter((p) => p.folder_id === id).length + all.filter((x) => x.parent_id === id).reduce((a, k) => a + pcount(k.id), 0);
  const FF = [["name", "ফোল্ডারের নাম * (যেমন: ঢাকা বিশ্ববিদ্যালয়)"], ["icon", "আইকন ইমোজি (ঐচ্ছিক, যেমন 🏛️)"], ["sort_order", "ক্রম", "number"], ["is_published", "শিক্ষার্থীদের দেখাবে", "check"]];
  const PF = [["title", "প্রশ্নপত্রের নাম * (যেমন: ২০১০)"], ["year", "সাল", "number"], ["session", "সেশন (২০০৯-১০)"], ["duration_min", "সময় (মিনিট)", "number"], ["negative_mark", "ভুল উত্তরে কাটা (যেমন ০.২৫)", "number"], ["full_marks", "পূর্ণমান", "number"], ["pdf_url", "প্রশ্নের PDF (ঐচ্ছিক)", "file"], ["solution_url", "সমাধান PDF (ঐচ্ছিক)", "file"], ["sort_order", "ক্রম", "number"], ["is_published", "শিক্ষার্থীদের দেখাবে", "check"]];
  const parts = [["সব উইং", {}], [`${wic} ${wnm}`, cur ? { w: wing } : null], ...chain.map((x, i) => [esc(x.name), i < chain.length - 1 ? { w: wing, f: x.id } : null])];
  pane().innerHTML = `<h1>${cur ? esc((cur.icon || "📁") + " " + cur.name) : wic + " " + wnm}</h1>${qbCrumb(parts)}
<div class="row-btns" style="margin:0 0 14px"><button class="btn" id="bf">➕ নতুন ফোল্ডার</button>${cur ? '<button class="btn o" id="bp">➕ প্রশ্নপত্র যোগ</button>' : ""}</div>
<form class="card" id="form" hidden></form>
<div class="card" id="many" hidden><h3>একসাথে অনেক ফোল্ডার</h3><div class="row-btns"><input id="manyi" placeholder="ক ইউনিট, খ ইউনিট, গ ইউনিট, ঘ ইউনিট" style="flex:1;min-width:220px"><button class="btn o" id="manyb">যোগ করুন</button></div></div>
<h3 style="margin:18px 0 8px">📁 ফোল্ডার (${bn(subs.length)})</h3><div id="fl"></div>
${cur ? `<h3 style="margin:22px 0 8px">📝 প্রশ্নপত্র (${bn(here.length)})</h3><div id="pl"></div>` : ""}`;
  let mode = null, row = null;
  const open = (m, r) => {
    mode = m; row = r || null;
    const F = m === "folder" ? FF : PF;
    $("#form").hidden = false; $("#many").hidden = m !== "folder" || !!r;
    $("#form").innerHTML = `<h3>${m === "folder" ? (r ? "ফোল্ডার সম্পাদনা" : "নতুন ফোল্ডার") : r ? "প্রশ্নপত্র সম্পাদনা" : "নতুন প্রশ্নপত্র"}</h3><div class="fields">${F.map((f) => field(f, r ? r[f[0]] : f[0] === "is_published" ? true : f[0] === "duration_min" ? 60 : f[0] === "negative_mark" ? 0.25 : "")).join("")}</div><div class="row-btns" style="margin-top:14px"><button class="btn">${r ? "আপডেট" : m === "folder" ? "ফোল্ডার বানান" : "যোগ করে প্রশ্ন দিন →"}</button><button type="button" class="btn g" id="cx">বাতিল</button></div>`;
    $("#cx").onclick = () => { $("#form").hidden = true; $("#many").hidden = true; };
    $("#form").scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  $("#bf").onclick = () => open("folder");
  if ($("#bp")) $("#bp").onclick = () => open("paper");
  $("#form").onsubmit = async (e) => {
    e.preventDefault();
    if (mode === "folder") {
      const o = readFields(FF); if (!o.name) return toast("ফোল্ডারের নাম দিন", true);
      o.sort_order = o.sort_order ?? 0;
      await q(row ? sb.from("qb_folders").update(o).eq("id", row.id) : sb.from("qb_folders").insert({ ...o, wing, parent_id: cur ? cur.id : null }));
      toast("সেভ হয়েছে"); return V.qbuni();
    }
    const o = readFields(PF); if (!o.title) return toast("প্রশ্নপত্রের নাম দিন", true);
    Object.assign(o, { duration_min: Math.round(o.duration_min || 60), negative_mark: o.negative_mark ?? 0, sort_order: o.sort_order ?? 0, year: o.year ? Math.round(o.year) : null });
    if (row) { await q(sb.from("qb_papers").update(o).eq("id", row.id)); toast("সেভ হয়েছে"); return V.qbuni(); }
    const [n] = await q(sb.from("qb_papers").insert({ ...o, folder_id: cur.id }).select("id")); toast("প্রশ্নপত্র তৈরি হয়েছে, এবার প্রশ্ন পেস্ট করুন");
    qbGo(wing, cur.id, n.id);
  };
  $("#manyb").onclick = async () => {
    const names = $("#manyi").value.split(/[,\n،]/).map((x) => x.trim()).filter(Boolean); if (!names.length) return toast("ফোল্ডারের নাম লিখুন", true);
    await q(sb.from("qb_folders").insert(names.map((name, i) => ({ name, wing, parent_id: cur ? cur.id : null, sort_order: subs.length + i + 1 })))); toast(`${bn(names.length)}টি ফোল্ডার যোগ হয়েছে`); V.qbuni();
  };
  $("#fl").innerHTML = subs.length ? subs.map((r) => `<div class="item"><span><b>${esc((r.icon || "📁") + " " + r.name)}</b><small>${bn(all.filter((x) => x.parent_id === r.id).length)}টি সাব-ফোল্ডার · ${bn(pcount(r.id))}টি প্রশ্নপত্র</small></span><div class="acts"><button class="btn sm" data-a="open" data-id="${r.id}">খুলুন →</button>${qbFlag(r, "is_published")}<button class="btn g sm" data-a="edit" data-id="${r.id}">নাম বদল</button><button class="btn d sm" data-a="del" data-id="${r.id}">মুছুন</button></div></div>`).join("") : empty("এখানে এখনো কোনো ফোল্ডার নেই। উপরের “➕ নতুন ফোল্ডার” চাপুন।");
  $("#fl").onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const r = subs.find((x) => x.id === b.dataset.id), a = b.dataset.a;
    if (a === "open") return qbGo(wing, r.id);
    if (a === "edit") return open("folder", r);
    if (a === "del") { if (!confirm(`"${r.name}" ফোল্ডার, এর সব সাব-ফোল্ডার, প্রশ্নপত্র ও প্রশ্ন মুছে যাবে। নিশ্চিত?`)) return; await q(sb.from("qb_folders").delete().eq("id", r.id)); }
    if (a === "flag") await q(sb.from("qb_folders").update({ is_published: !r.is_published }).eq("id", r.id));
    V.qbuni();
  };
  if (cur) {
    $("#pl").innerHTML = here.length ? here.map((r) => { const c = qs.filter((x) => x.paper_id === r.id).length; return `<div class="item"><span><b>${esc(r.title)}</b><small>${r.year ? bn(r.year).replace(/,/g, "") + " · " : ""}${bn(c)}টি প্রশ্ন · ${bn(r.duration_min)} মিনিট${c ? "" : " · ⚠ প্রশ্ন যোগ হয়নি"}</small></span><div class="acts"><button class="btn sm" data-a="qs" data-id="${r.id}">📝 প্রশ্ন (${bn(c)})</button>${qbFlag(r, "is_published")}<button class="btn g sm" data-a="edit" data-id="${r.id}">এডিট</button><button class="btn d sm" data-a="del" data-id="${r.id}">মুছুন</button></div></div>`; }).join("") : empty("এই ফোল্ডারে এখনো কোনো প্রশ্নপত্র নেই। উপরের “➕ প্রশ্নপত্র যোগ” চাপুন।");
    $("#pl").onclick = async (e) => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      const r = here.find((x) => x.id === b.dataset.id), a = b.dataset.a;
      if (a === "qs") return qbGo(wing, cur.id, r.id);
      if (a === "edit") return open("paper", r);
      if (a === "del") { if (!confirm(`"${r.title}" ও এর সব প্রশ্ন মুছে যাবে। নিশ্চিত?`)) return; await q(sb.from("qb_papers").delete().eq("id", r.id)); }
      if (a === "flag") { if (!r.is_published && !qs.some((x) => x.paper_id === r.id)) return toast("আগে প্রশ্ন যোগ করুন", true); await q(sb.from("qb_papers").update({ is_published: !r.is_published }).eq("id", r.id)); }
      V.qbuni();
    };
  }
}

// ৩) প্রশ্ন পেস্ট
async function qbPaper(t) {
  const [[paper], old, all] = await Promise.all([q(sb.from("qb_papers").select("*").eq("id", qbS.p)), q(sb.from("qb_questions").select("*").eq("paper_id", qbS.p).order("sort_order")), q(sb.from("qb_folders").select("id,parent_id,wing,name,icon"))]);
  if (t !== turn) return;
  if (!paper) return qbGo();
  const chain = qbChain(all, paper.folder_id), wing = chain[0]?.wing || qbS.w, [wic, wnm] = QW[wing] || QW.university, text = MCQ.serialize(old.map((o) => ({ q: o.question, o: o.options, a: o.answer, e: o.explanation })));
  const parts = [["সব উইং", {}], [`${wic} ${wnm}`, { w: wing }], ...chain.map((x) => [esc(x.name), { w: wing, f: x.id }]), [esc(paper.title), null]];
  const backTo = () => qbGo(wing, paper.folder_id);
  pane().innerHTML = `<div class="head"><h1>${esc(paper.title)}</h1><button class="btn g" id="back">← ফোল্ডারে ফিরুন</button></div>${qbCrumb(parts)}
<div class="card qcard"><h3>MCQ প্রশ্ন পেস্ট করুন (${old.length ? bn(old.length) + "টি আছে, নতুন করে সেভ করলে বদলে যাবে" : "এখনো নেই"})</h3><p class="sub">সব প্রশ্ন একসাথে পেস্ট করুন। প্রতিটি প্রশ্নে ক) খ) গ) ঘ) অপশন এবং <b>উত্তর: ক</b> (বা সঠিক অপশনের আগে *) লিখুন; চাইলে <b>ব্যাখ্যা:</b> দিন। নিচে প্রিভিউ দেখে সেভ করুন।</p>
<textarea id="raw" rows="18" placeholder="১. বাংলাদেশের রাজধানী কোনটি?&#10;ক) ঢাকা&#10;খ) খুলনা&#10;গ) রাজশাহী&#10;ঘ) সিলেট&#10;উত্তর: ক&#10;ব্যাখ্যা: ঢাকা বাংলাদেশের রাজধানী।">${esc(text)}</textarea><div id="preview"></div>
<div class="row-btns" style="margin-top:16px"><button class="btn o" id="save">সেভ করুন</button></div></div>`;
  let list = [], dirty = false, wait;
  const preview = () => {
    list = MCQ.parse($("#raw").value); const bad = list.filter((p) => p.error).length;
    $("#preview").innerHTML = list.length ? `<p style="margin-top:14px"><span class="chip ok">ঠিক আছে ${bn(list.length - bad)}টি</span> ${bad ? `<span class="chip bad">সমস্যা ${bn(bad)}টি</span>` : ""}</p>${bad ? `<ul>${list.map((p, i) => p.error ? `<li>${bn(i + 1)} নম্বর: ${esc(p.error)}</li>` : "").join("")}</ul>` : ""}` : "";
  };
  preview();
  $("#raw").oninput = () => { dirty = true; clearTimeout(wait); wait = setTimeout(preview, 300); };
  $("#back").onclick = () => { if (!dirty || confirm("সেভ না করে ফিরে যাবেন?")) backTo(); };
  $("#save").onclick = async () => {
    preview();
    if (!list.length) return toast("কোনো প্রশ্ন পাওয়া যায়নি", true);
    const bad = list.findIndex((p) => p.error); if (bad >= 0) return toast(`${bn(bad + 1)} নম্বর প্রশ্নে সমস্যা: ${list[bad].error}`, true);
    $("#save").disabled = true;
    try {
      await q(sb.from("qb_questions").delete().eq("paper_id", paper.id));
      const rows = list.map((p, i) => ({ paper_id: paper.id, question: p.q, options: p.o, answer: p.a, explanation: p.e || null, sort_order: i + 1 }));
      for (let i = 0; i < rows.length; i += 200) await q(sb.from("qb_questions").insert(rows.slice(i, i + 200)));
    } catch (e) { $("#save").disabled = false; return toast(e.message || "সেভ হয়নি", true); }
    toast(`${bn(list.length)}টি প্রশ্ন সেভ হয়েছে`); backTo();
  };
}
