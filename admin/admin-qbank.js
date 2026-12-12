// বিশ্ববিদ্যালয় প্রশ্নব্যাংক: বিশ্ববিদ্যালয় → ইউনিট → প্রশ্নপত্র → MCQ (পেস্ট করে)
let qbS = { u: "", n: "", p: "" };
V.qbuni = async () => {
  const t = ++turn, hint = '<p class="mute">টেবিল না থাকলে Supabase SQL Editor-এ <b>update-11.sql</b> একবার চালান।</p>';
  try {
    if (qbS.p) return await qbPaper(t);
    if (qbS.n) return await qbPapers(t);
    if (qbS.u) return await qbUnits(t);
    return await qbUnis(t);
  } catch (e) { if (t === turn) pane().innerHTML = `<h1>🏛️ বিশ্ববিদ্যালয় প্রশ্নব্যাংক</h1><div class="card"><p>লোড করা যায়নি: ${esc(e.message || e)}</p>${hint}</div>`; }
};
const qbGo = (u, n, p) => { qbS = { u: u || "", n: n || "", p: p || "" }; V.qbuni(); };
const crumb = (parts) => `<p class="crumbs">${parts.map(([l, f], i) => (f ? `<a href="#qbuni" data-go="${i}">${l}</a>` : `<b>${l}</b>`)).join(" › ")}</p>`;
const flagBtn = (r, k) => `<button class="btn g sm" data-a="flag" data-id="${r.id}">${r[k] ? "✓ চালু" : "লুকানো"}</button>`;

// ১) বিশ্ববিদ্যালয়
async function qbUnis(t) {
  const [rows, units, papers] = await Promise.all([q(sb.from("qb_universities").select("*").order("sort_order").order("created_at")), q(sb.from("qb_units").select("id,university_id")), q(sb.from("qb_papers").select("id,unit_id"))]);
  if (t !== turn) return;
  const F = [["name", "বিশ্ববিদ্যালয়ের নাম * (যেমন: ঢাকা বিশ্ববিদ্যালয়)"], ["short_name", "সংক্ষিপ্ত নাম (DU)"], ["logo_url", "লোগো", "file"], ["sort_order", "ক্রম", "number"], ["description", "বিবরণ", "area"], ["is_published", "শিক্ষার্থীদের দেখাবে", "check"]];
  pane().innerHTML = `<h1>🏛️ বিশ্ববিদ্যালয় প্রশ্নব্যাংক</h1>${crumb([["সব বিশ্ববিদ্যালয়"]])}<p class="mute">ধাপ: বিশ্ববিদ্যালয় যোগ → ইউনিট (ক/খ/গ) → প্রশ্নপত্র (সাল) → MCQ পেস্ট। শিক্ষার্থীরা প্রোফাইল ও প্রশ্নব্যাংক পেজ থেকে উত্তরসহ পড়বে ও অনুশীলন করবে।</p>
<form class="card" id="form"></form><div id="list"></div>`;
  let cur = null;
  const form = (r) => {
    cur = r || null;
    $("#form").innerHTML = `<h3>${r ? "সম্পাদনা" : "নতুন বিশ্ববিদ্যালয়"}</h3><div class="fields">${F.map((f) => field(f, r ? r[f[0]] : f[0] === "is_published" ? true : "")).join("")}</div><div class="row-btns" style="margin-top:14px"><button class="btn">${r ? "আপডেট" : "যোগ করুন"}</button>${r ? '<button type="button" class="btn g" id="cx">বাতিল</button>' : ""}</div>`;
    if (r) $("#cx").onclick = () => form();
  };
  form();
  $("#form").onsubmit = async (e) => {
    e.preventDefault();
    const o = readFields(F); if (!o.name) return toast("নাম দিন", true);
    o.sort_order = o.sort_order ?? 0;
    await q(cur ? sb.from("qb_universities").update(o).eq("id", cur.id) : sb.from("qb_universities").insert(o));
    toast("সেভ হয়েছে"); V.qbuni();
  };
  $("#list").innerHTML = rows.length ? rows.map((r) => { const us = units.filter((x) => x.university_id === r.id), ps = papers.filter((p) => us.some((u) => u.id === p.unit_id)); return `<div class="item"><span><b>${esc(r.name)}</b><small>${bn(us.length)}টি ইউনিট · ${bn(ps.length)}টি প্রশ্নপত্র</small></span><div class="acts"><button class="btn sm" data-a="open" data-id="${r.id}">ইউনিট খুলুন →</button>${flagBtn(r, "is_published")}<button class="btn g sm" data-a="edit" data-id="${r.id}">এডিট</button><button class="btn d sm" data-a="del" data-id="${r.id}">মুছুন</button></div></div>`; }).join("") : empty("এখনো কোনো বিশ্ববিদ্যালয় যোগ হয়নি।");
  $("#list").onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const r = rows.find((x) => x.id === b.dataset.id), a = b.dataset.a;
    if (a === "open") return qbGo(r.id);
    if (a === "edit") { form(r); return $("#form").scrollIntoView(); }
    if (a === "del") { if (!confirm(`"${r.name}" ও এর সব ইউনিট, প্রশ্নপত্র ও প্রশ্ন মুছে যাবে। নিশ্চিত?`)) return; await q(sb.from("qb_universities").delete().eq("id", r.id)); }
    if (a === "flag") await q(sb.from("qb_universities").update({ is_published: !r.is_published }).eq("id", r.id));
    V.qbuni();
  };
}

// ২) ইউনিট
async function qbUnits(t) {
  const [[uni], rows, papers] = await Promise.all([q(sb.from("qb_universities").select("*").eq("id", qbS.u)), q(sb.from("qb_units").select("*").eq("university_id", qbS.u).order("sort_order").order("created_at")), q(sb.from("qb_papers").select("id,unit_id"))]);
  if (t !== turn) return;
  if (!uni) return qbGo();
  const F = [["name", "ইউনিটের নাম * (যেমন: ক ইউনিট)"], ["sort_order", "ক্রম", "number"], ["is_published", "শিক্ষার্থীদের দেখাবে", "check"]];
  pane().innerHTML = `<h1>${esc(uni.name)}: ইউনিট</h1>${crumb([["সব বিশ্ববিদ্যালয়", 1], [esc(uni.name)]])}
<div class="card"><h3>একসাথে অনেক ইউনিট যোগ</h3><div class="row-btns"><input id="many" placeholder="ক ইউনিট, খ ইউনিট, গ ইউনিট, ঘ ইউনিট" style="flex:1;min-width:220px"><button class="btn o" id="manyb">যোগ করুন</button></div></div>
<form class="card" id="form"></form><div id="list"></div>`;
  let cur = null;
  const form = (r) => {
    cur = r || null;
    $("#form").innerHTML = `<h3>${r ? "ইউনিট সম্পাদনা" : "একটি ইউনিট যোগ"}</h3><div class="fields">${F.map((f) => field(f, r ? r[f[0]] : f[0] === "is_published" ? true : "")).join("")}</div><div class="row-btns" style="margin-top:14px"><button class="btn">${r ? "আপডেট" : "যোগ করুন"}</button>${r ? '<button type="button" class="btn g" id="cx">বাতিল</button>' : ""}</div>`;
    if (r) $("#cx").onclick = () => form();
  };
  form();
  $("#manyb").onclick = async () => {
    const names = $("#many").value.split(/[,\n،]/).map((x) => x.trim()).filter(Boolean); if (!names.length) return toast("ইউনিটের নাম লিখুন", true);
    await q(sb.from("qb_units").insert(names.map((name, i) => ({ university_id: uni.id, name, sort_order: rows.length + i + 1 })))); toast(`${bn(names.length)}টি ইউনিট যোগ হয়েছে`); V.qbuni();
  };
  $("#form").onsubmit = async (e) => {
    e.preventDefault();
    const o = readFields(F); if (!o.name) return toast("নাম দিন", true);
    o.sort_order = o.sort_order ?? 0;
    await q(cur ? sb.from("qb_units").update(o).eq("id", cur.id) : sb.from("qb_units").insert({ ...o, university_id: uni.id }));
    toast("সেভ হয়েছে"); V.qbuni();
  };
  $("#list").innerHTML = rows.length ? rows.map((r) => `<div class="item"><span><b>${esc(r.name)}</b><small>${bn(papers.filter((p) => p.unit_id === r.id).length)}টি প্রশ্নপত্র</small></span><div class="acts"><button class="btn sm" data-a="open" data-id="${r.id}">প্রশ্নপত্র →</button>${flagBtn(r, "is_published")}<button class="btn g sm" data-a="edit" data-id="${r.id}">এডিট</button><button class="btn d sm" data-a="del" data-id="${r.id}">মুছুন</button></div></div>`).join("") : empty("এই বিশ্ববিদ্যালয়ে এখনো কোনো ইউনিট নেই।");
  $("#list").onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const r = rows.find((x) => x.id === b.dataset.id), a = b.dataset.a;
    if (a === "open") return qbGo(uni.id, r.id);
    if (a === "edit") { form(r); return $("#form").scrollIntoView(); }
    if (a === "del") { if (!confirm(`"${r.name}" ও এর সব প্রশ্নপত্র মুছে যাবে। নিশ্চিত?`)) return; await q(sb.from("qb_units").delete().eq("id", r.id)); }
    if (a === "flag") await q(sb.from("qb_units").update({ is_published: !r.is_published }).eq("id", r.id));
    V.qbuni();
  };
  pane().querySelector(".crumbs").onclick = (e) => { if (e.target.closest("a")) { e.preventDefault(); qbGo(); } };
}

// ৩) প্রশ্নপত্র
async function qbPapers(t) {
  const [[unit]] = [await q(sb.from("qb_units").select("*,qb_universities(id,name)").eq("id", qbS.n))];
  const [rows, qs] = await Promise.all([q(sb.from("qb_papers").select("*").eq("unit_id", qbS.n).order("year", { ascending: false }).order("sort_order")), q(sb.from("qb_questions").select("paper_id").limit(50000))]);
  if (t !== turn) return;
  if (!unit) return qbGo();
  const F = [["title", "প্রশ্নপত্রের নাম * (যেমন: ২০২৩-২৪ সেশন, ক ইউনিট)"], ["year", "সাল", "number"], ["session", "সেশন (২০২৩-২৪)"], ["duration_min", "সময় (মিনিট)", "number"], ["negative_mark", "ভুল উত্তরে কাটা (যেমন ০.২৫)", "number"], ["full_marks", "পূর্ণমান", "number"], ["pdf_url", "প্রশ্নের PDF (ঐচ্ছিক)", "file"], ["solution_url", "সমাধান PDF (ঐচ্ছিক)", "file"], ["sort_order", "ক্রম", "number"], ["is_published", "শিক্ষার্থীদের দেখাবে", "check"]];
  pane().innerHTML = `<h1>${esc(unit.name)}: প্রশ্নপত্র</h1>${crumb([["সব বিশ্ববিদ্যালয়", 1], [esc(unit.qb_universities?.name || ""), 1], [esc(unit.name)]])}
<form class="card" id="form"></form><div id="list"></div>`;
  let cur = null;
  const form = (r) => {
    cur = r || null;
    $("#form").innerHTML = `<h3>${r ? "প্রশ্নপত্র সম্পাদনা" : "নতুন প্রশ্নপত্র"}</h3><div class="fields">${F.map((f) => field(f, r ? r[f[0]] : f[0] === "is_published" ? true : f[0] === "duration_min" ? 60 : f[0] === "negative_mark" ? 0.25 : "")).join("")}</div><div class="row-btns" style="margin-top:14px"><button class="btn">${r ? "আপডেট" : "যোগ করে প্রশ্ন দিন →"}</button>${r ? '<button type="button" class="btn g" id="cx">বাতিল</button>' : ""}</div>`;
    if (r) $("#cx").onclick = () => form();
  };
  form();
  $("#form").onsubmit = async (e) => {
    e.preventDefault();
    const o = readFields(F); if (!o.title) return toast("নাম দিন", true);
    Object.assign(o, { duration_min: Math.round(o.duration_min || 60), negative_mark: o.negative_mark ?? 0, sort_order: o.sort_order ?? 0, year: o.year ? Math.round(o.year) : null });
    if (cur) { await q(sb.from("qb_papers").update(o).eq("id", cur.id)); toast("সেভ হয়েছে"); return V.qbuni(); }
    const [n] = await q(sb.from("qb_papers").insert({ ...o, unit_id: unit.id }).select("id")); toast("প্রশ্নপত্র তৈরি হয়েছে, এবার প্রশ্ন পেস্ট করুন");
    qbGo(unit.university_id, unit.id, n.id);
  };
  $("#list").innerHTML = rows.length ? rows.map((r) => { const c = qs.filter((x) => x.paper_id === r.id).length; return `<div class="item"><span><b>${esc(r.title)}</b><small>${r.year ? bn(r.year) + " · " : ""}${bn(c)}টি প্রশ্ন · ${bn(r.duration_min)} মিনিট${c ? "" : " · ⚠ প্রশ্ন যোগ হয়নি"}</small></span><div class="acts"><button class="btn sm" data-a="qs" data-id="${r.id}">📝 প্রশ্ন (${bn(c)})</button>${flagBtn(r, "is_published")}<button class="btn g sm" data-a="edit" data-id="${r.id}">এডিট</button><button class="btn d sm" data-a="del" data-id="${r.id}">মুছুন</button></div></div>`; }).join("") : empty("এই ইউনিটে এখনো কোনো প্রশ্নপত্র নেই।");
  $("#list").onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const r = rows.find((x) => x.id === b.dataset.id), a = b.dataset.a;
    if (a === "qs") return qbGo(unit.university_id, unit.id, r.id);
    if (a === "edit") { form(r); return $("#form").scrollIntoView(); }
    if (a === "del") { if (!confirm(`"${r.title}" ও এর সব প্রশ্ন মুছে যাবে। নিশ্চিত?`)) return; await q(sb.from("qb_papers").delete().eq("id", r.id)); }
    if (a === "flag") { if (!r.is_published && !qs.some((x) => x.paper_id === r.id)) return toast("আগে প্রশ্ন যোগ করুন", true); await q(sb.from("qb_papers").update({ is_published: !r.is_published }).eq("id", r.id)); }
    V.qbuni();
  };
  pane().querySelector(".crumbs").onclick = (e) => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); const i = +a.dataset.go; i === 0 ? qbGo() : qbGo(unit.university_id); };
}

// ৪) প্রশ্ন পেস্ট
async function qbPaper(t) {
  const [[paper], old] = await Promise.all([q(sb.from("qb_papers").select("*,qb_units(id,name,university_id,qb_universities(name))").eq("id", qbS.p)), q(sb.from("qb_questions").select("*").eq("paper_id", qbS.p).order("sort_order"))]);
  if (t !== turn) return;
  if (!paper) return qbGo();
  const un = paper.qb_units, text = MCQ.serialize(old.map((o) => ({ q: o.question, o: o.options, a: o.answer, e: o.explanation })));
  pane().innerHTML = `<div class="head"><h1>${esc(paper.title)}</h1><button class="btn g" id="back">← প্রশ্নপত্রের তালিকা</button></div>${crumb([["সব বিশ্ববিদ্যালয়", 1], [esc(un?.qb_universities?.name || ""), 1], [esc(un?.name || ""), 1], [esc(paper.title)]])}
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
  $("#back").onclick = () => { if (!dirty || confirm("সেভ না করে ফিরে যাবেন?")) qbGo(un.university_id, un.id); };
  pane().querySelector(".crumbs").onclick = (e) => { const a = e.target.closest("a"); if (!a) return; e.preventDefault(); const i = +a.dataset.go; if (dirty && !confirm("সেভ না করে ফিরে যাবেন?")) return; i === 0 ? qbGo() : i === 1 ? qbGo(un.university_id) : qbGo(un.university_id, un.id); };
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
    toast(`${bn(list.length)}টি প্রশ্ন সেভ হয়েছে`); qbGo(un.university_id, un.id);
  };
}
