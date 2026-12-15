// প্রশ্নব্যাংক ফোল্ডার: উইং (জব/বিশ্ববিদ্যালয়/নার্সিং) → ফোল্ডার → সাব-ফোল্ডার (যত গভীরে খুশি) → প্রশ্নপত্র → MCQ পেস্ট
// প্রতিটি ফোল্ডার/প্রশ্নপত্র ফ্রি বা পেইড করা যায়, এবং কোনো কোর্সে যুক্ত করা যায় (update-14.sql)
let qbS = { w: "", f: "", p: "" };
const QW = { job: ["💼", "জব প্রস্তুতি", "#2563eb"], university: ["🎓", "বিশ্ববিদ্যালয়", "#7c3aed"], nursing: ["🩺", "নার্সিং", "#059669"] };
const QB_SAMPLE = `বিষয়: বাংলা
১. বাংলাদেশের রাজধানী কোনটি?
ক) ঢাকা
খ) খুলনা
গ) রাজশাহী
ঘ) সিলেট
উত্তর: ক
ব্যাখ্যা: ঢাকা বাংলাদেশের রাজধানী।

২. "আমার সোনার বাংলা" গানটির রচয়িতা কে?
ক) নজরুল ইসলাম
খ) রবীন্দ্রনাথ ঠাকুর
গ) জীবনানন্দ দাশ
ঘ) দ্বিজেন্দ্রলাল রায়
উত্তর: খ

বিষয়: সাধারণ জ্ঞান
৩. বাংলাদেশ স্বাধীন হয় কত সালে?
ক) ১৯৪৭
খ) ১৯৭১
গ) ১৯৫২
ঘ) ১৯৯০
উত্তর: খ`;

(() => {
  if (document.getElementById("qbx-css")) return;
  const s = document.createElement("style"); s.id = "qbx-css";
  s.textContent = `.adm .qbx-chip{display:inline-block;border-radius:99px;font-size:12px;padding:1px 9px;margin-left:4px;font-weight:700}
.adm .qbx-chip.free{background:#dcfce7;color:#15803d}.adm .qbx-chip.paid{background:#fef3c7;color:#b45309}.adm .qbx-chip.link{background:#e0e7ff;color:#4338ca}
.adm .qbx-ck{width:18px;height:18px;margin-right:10px;flex:none;accent-color:#4f46e5}.adm .item.qbx{display:flex;align-items:center}.adm .item.qbx>span{flex:1}
.adm .qbx-bulk{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#eef2ff;border-radius:14px;padding:10px 12px;margin:10px 0}.adm .qbx-bulk select{max-width:260px}
.adm .qbx-modes{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.adm .qbx-modes label{display:flex;gap:6px;align-items:center;border:1.5px solid #dfe4f1;border-radius:12px;padding:7px 12px;cursor:pointer;background:#fff}.adm .qbx-modes input:checked+span{font-weight:700;color:#4338ca}
.adm .qbx-top{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.adm .qbx-stat{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;align-items:center}
.adm .qbx-sub{display:inline-block;background:#f3e8ff;color:#7e22ce;border-radius:99px;font-size:12px;padding:1px 9px;margin-bottom:6px}
.adm .sbk{border:2px solid #e0e7ff;border-radius:16px;padding:12px 14px;margin:12px 0;background:#fafaff}.adm .sbk-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.adm .sbk-n{background:#4f46e5;color:#fff;border-radius:99px;min-width:26px;height:26px;display:grid;place-items:center;font-size:13px;font-weight:700;padding:0 8px}
.adm .sbk-h input{flex:1;min-width:160px;font-weight:700}.adm .sbk textarea{min-height:170px;font-family:inherit;line-height:1.55}.adm .sbk-pv{margin-top:8px}.adm .sbk-pv summary{cursor:pointer;font-weight:700;color:#4338ca;padding:4px 0}
.adm .sbk-q{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:8px 12px;margin:6px 0}.adm .sbk-q h4{margin:0 0 4px;font-size:15px}.adm .sbk-tot{display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:#eef2ff;border-radius:14px;padding:10px 12px;margin:12px 0}
.adm .ccg{margin:14px 0 6px}.adm .ccg h4{margin:0 0 8px;font-size:16px}.adm textarea.qbx-ta{min-height:300px;font-family:inherit;line-height:1.6}`;
  document.head.appendChild(s);
})();

V.qbuni = async () => {
  const t = ++turn;
  try {
    if (qbS.p) return await qbPaper(t);
    if (qbS.w || qbS.f) return await qbFolder(t);
    return await qbWings(t);
  } catch (e) { if (t === turn) pane().innerHTML = `<h1>📂 প্রশ্নব্যাংক ফোল্ডার</h1><div class="card"><p>লোড করা যায়নি: ${esc(e.message || e)}</p><p class="mute">টেবিল না থাকলে Supabase SQL Editor-এ <b>update-11.sql</b>, <b>update-12.sql</b> তারপর <b>update-14.sql</b> একবার চালান।</p></div>`; }
};
const qbGo = (w, f, p) => { qbS = { w: w || "", f: f || "", p: p || "" }; V.qbuni(); };
const qbCrumb = (parts) => { const html = `<p class="crumbs">${parts.map(([l, s], i) => (s ? `<a href="#qbuni" data-i="${i}">${l}</a>` : `<b>${l}</b>`)).join(" › ")}</p>`; setTimeout(() => { const c = pane().querySelector(".crumbs"); if (c) c.onclick = (e) => { const a = e.target.closest("a[data-i]"); if (!a) return; e.preventDefault(); const s = parts[+a.dataset.i][1]; qbGo(s.w, s.f, s.p); }; }); return html; };
const qbFlag = (r, k) => `<button class="btn g sm" data-a="flag" data-id="${r.id}">${r[k] ? "✓ চালু" : "লুকানো"}</button>`;
const qbChain = (all, id) => { const c = []; for (let x = all.find((y) => y.id === id), n = 0; x && n < 15; x = all.find((y) => y.id === x.parent_id), n++) c.unshift(x); return c; };

// কোর্স তালিকা (উইংয়ের নামসহ)
const qbCourses = async () => {
  const [cs, ws] = await Promise.all([q(sb.from("courses").select("id,title,wing_id").order("title")), q(sb.from("wings").select("id,name"))]);
  const wn = Object.fromEntries(ws.map((w) => [w.id, w.name]));
  return cs.map((c) => ({ id: c.id, title: c.title, label: c.title + (wn[c.wing_id] ? " — " + wn[c.wing_id] : "") }));
};
// ফ্রি/পেইড চিহ্ন
const qbAcc = (r, cm) => { const c = r.course_id ? cm[r.course_id] : ""; return r.course_id && r.is_free === false ? `<span class="qbx-chip paid">🔒 পেইড · ${esc(c || "কোর্স")}</span>` : r.course_id ? `<span class="qbx-chip link">🔗 ${esc(c || "কোর্স")}</span><span class="qbx-chip free">🔓 ফ্রি</span>` : `<span class="qbx-chip free">🔓 ফ্রি</span>`; };
const qbAccFields = (courses) => [["is_free", "প্রবেশাধিকার", "select", [["1", "🔓 ফ্রি (সবাই দেখবে)"], ["0", "🔒 পেইড (শুধু ওই কোর্সের শিক্ষার্থী)"]]], ["course_id", "কোন কোর্সে যুক্ত (কোর্স পেজেও দেখাবে)", "select", [["", "— কোনো কোর্স নয় —"], ...courses.map((c) => [c.id, c.label])]]];
const qbAccRead = (o) => { o.is_free = o.is_free !== "0"; if (!o.is_free && !o.course_id) { toast("পেইড করতে হলে কোন কোর্সের শিক্ষার্থীরা দেখবে তা বাছুন", true); return false; } return true; };
// সেভ: update-14.sql না চালানো থাকলে প্রবেশাধিকার ছাড়া সেভ হবে
async function qbSave(table, id, o, parent) {
  const run = (obj) => (id ? sb.from(table).update(obj).eq("id", id).select("id") : sb.from(table).insert({ ...parent, ...obj }).select("id"));
  let r = await run(o);
  if (r.error && /is_free|course_id|column/i.test(r.error.message)) { const { is_free, course_id, ...rest } = o; r = await run(rest); if (!r.error) toast("প্রবেশাধিকার সেভ হয়নি: Supabase-এ update-14.sql চালান", true); }
  if (r.error) { toast(r.error.message, true); throw r.error; }
  return (r.data || [])[0];
}
// একসাথে অনেকগুলোর প্রবেশাধিকার বদলানো
async function qbBulk(sel, patch) {
  for (const [table, key] of [["qb_folders", "f"], ["qb_papers", "p"]]) {
    const ids = sel.filter((x) => x.t === key).map((x) => x.id); if (!ids.length) continue;
    const { error } = await sb.from(table).update(patch).in("id", ids);
    if (error) { toast(error.message + " (update-14.sql চালানো আছে?)", true); return false; }
  }
  return true;
}

// ১) তিনটি উইং
async function qbWings(t) {
  const [fs, ps] = await Promise.all([q(sb.from("qb_folders").select("id,parent_id,wing")), q(sb.from("qb_papers").select("id,folder_id"))]);
  if (t !== turn) return;
  pane().innerHTML = `<h1>📂 প্রশ্নব্যাংক ফোল্ডার</h1><p class="mute">উইং খুলুন → নতুন ফোল্ডার বানান (যেমন: ঢাকা বিশ্ববিদ্যালয়) → তার ভেতরে আবার ফোল্ডার (ক ইউনিট) → তার ভেতরে প্রশ্নপত্র (২০১০) → অনেকগুলো প্রশ্ন একসাথে পেস্ট। ফোল্ডার বানালেই শিক্ষার্থীদের পেজে বাটন হয়ে যাবে। যেকোনো ফোল্ডার বা প্রশ্নপত্র <b>ফ্রি/পেইড</b> করা এবং <b>কোর্সে যুক্ত</b> করা যায়।</p>
<div class="qbw">${Object.entries(QW).map(([k, [ic, n, c]]) => { const mine = fs.filter((f) => f.wing === k), pp = ps.filter((p) => mine.some((f) => f.id === p.folder_id)); return `<a href="#qbuni" class="qbwc" data-w="${k}" style="--c:${c}"><span>${ic}</span><b>${n}</b><small>${bn(mine.filter((f) => !f.parent_id).length)}টি ফোল্ডার · মোট ${bn(mine.length)}টি · ${bn(pp.length)}টি প্রশ্নপত্র</small></a>`; }).join("")}</div>`;
  pane().querySelector(".qbw").onclick = (e) => { const a = e.target.closest("[data-w]"); if (a) { e.preventDefault(); qbGo(a.dataset.w); } };
}

// ২) উইংয়ের ভেতর বা কোনো ফোল্ডারের ভেতর
async function qbFolder(t) {
  const [all, papers, courses] = await Promise.all([q(sb.from("qb_folders").select("*").order("sort_order").order("created_at")), q(sb.from("qb_papers").select("*").order("year", { ascending: false }).order("sort_order")), qbCourses()]);
  const legacy = papers.length && papers[0].q_count === undefined, qs = legacy ? await q(sb.from("qb_questions").select("paper_id").limit(50000)) : [];
  if (t !== turn) return;
  const cm = Object.fromEntries(courses.map((c) => [c.id, c.title])), qn = (p) => (legacy ? qs.filter((x) => x.paper_id === p.id).length : p.q_count || 0);
  const cur = qbS.f ? all.find((x) => x.id === qbS.f) : null;
  if (qbS.f && !cur) return qbGo(qbS.w);
  const wing = cur ? cur.wing : qbS.w, [wic, wnm] = QW[wing] || QW.university, chain = cur ? qbChain(all, cur.id) : [];
  const subs = all.filter((x) => (cur ? x.parent_id === cur.id : !x.parent_id && x.wing === wing)), here = cur ? papers.filter((p) => p.folder_id === cur.id) : [];
  const pcount = (id) => papers.filter((p) => p.folder_id === id).length + all.filter((x) => x.parent_id === id).reduce((a, k) => a + pcount(k.id), 0);
  const FF = [["name", "ফোল্ডারের নাম * (যেমন: ঢাকা বিশ্ববিদ্যালয়)"], ["icon", "আইকন ইমোজি (ঐচ্ছিক, যেমন 🏛️)"], ["sort_order", "ক্রম", "number"], ...qbAccFields(courses), ["is_published", "শিক্ষার্থীদের দেখাবে", "check"]];
  const parts = [["সব উইং", {}], [`${wic} ${wnm}`, cur ? { w: wing } : null], ...chain.map((x, i) => [esc(x.name), i < chain.length - 1 ? { w: wing, f: x.id } : null])];
  const bulkBar = (n) => (n ? `<div class="qbx-bulk"><label class="ck"><input type="checkbox" id="ckall"> সব বাছুন</label><select id="bc"><option value="">— কোর্স বাছুন —</option>${courses.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join("")}</select><button class="btn sm" data-b="paid">🔒 পেইড করে যুক্ত করুন</button><button class="btn g sm" data-b="free">🔓 ফ্রি রেখে যুক্ত করুন</button><button class="btn g sm" data-b="open">🔓 ফ্রি করুন (কোর্স-লিংক মুছুন)</button></div>` : "");
  pane().innerHTML = `<h1>${cur ? esc((cur.icon || "📁") + " " + cur.name) : wic + " " + wnm}</h1>${qbCrumb(parts)}
${cur ? `<p>${qbAcc(cur, cm)}</p>` : ""}<div class="row-btns" style="margin:0 0 14px"><button class="btn" id="bf">➕ নতুন ফোল্ডার</button>${cur ? '<button class="btn o" id="bp">⚡ প্রশ্নপত্র + প্রশ্ন একসাথে যোগ</button><button class="btn g" id="bed">⚙️ এই ফোল্ডারের সেটিং</button>' : ""}</div>
<form class="card" id="form" hidden></form>
<div class="card" id="many" hidden><h3>একসাথে অনেক ফোল্ডার</h3><div class="row-btns"><input id="manyi" placeholder="ক ইউনিট, খ ইউনিট, গ ইউনিট, ঘ ইউনিট" style="flex:1;min-width:220px"><button class="btn o" id="manyb">যোগ করুন</button></div></div>
${subs.length || here.length ? bulkBar(subs.length + here.length) : ""}
<h3 style="margin:18px 0 8px">📁 ফোল্ডার (${bn(subs.length)})</h3><div id="fl"></div>
${cur ? `<h3 style="margin:22px 0 8px">📝 প্রশ্নপত্র (${bn(here.length)})</h3><div id="pl"></div>` : ""}`;
  let row = null;
  const open = (r) => {
    row = r || null;
    const v = r ? { ...r, is_free: r.is_free === false ? "0" : "1" } : { is_published: true, is_free: "1", course_id: cur?.course_id || "" };
    $("#form").hidden = false; $("#many").hidden = !!r;
    $("#form").innerHTML = `<h3>${r ? "ফোল্ডার সম্পাদনা" : "নতুন ফোল্ডার"}</h3><div class="fields">${FF.map((f) => field(f, v[f[0]])).join("")}</div><div class="row-btns" style="margin-top:14px"><button class="btn">${r ? "আপডেট" : "যোগ করুন"}</button><button type="button" class="btn g" id="cx">বাতিল</button></div>`;
    $("#cx").onclick = () => { $("#form").hidden = true; $("#many").hidden = true; };
    $("#form").scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  $("#bf").onclick = () => open();
  if ($("#bp")) $("#bp").onclick = () => qbGo(wing, cur.id, "new");
  if ($("#bed")) $("#bed").onclick = () => open(cur);
  $("#form").onsubmit = async (e) => {
    e.preventDefault();
    const o = readFields(FF); if (!o.name) return toast("ফোল্ডারের নাম দিন", true);
    if (!qbAccRead(o)) return;
    o.sort_order = o.sort_order ?? 0;
    await qbSave("qb_folders", row?.id, o, { wing, parent_id: row ? undefined : cur ? cur.id : null });
    toast("সেভ হয়েছে"); V.qbuni();
  };
  $("#manyb").onclick = async () => {
    const names = $("#manyi").value.split(/[,\n،]/).map((x) => x.trim()).filter(Boolean); if (!names.length) return toast("ফোল্ডারের নাম লিখুন", true);
    await q(sb.from("qb_folders").insert(names.map((name, i) => ({ name, wing, parent_id: cur ? cur.id : null, sort_order: subs.length + i + 1 })))); toast(`${bn(names.length)}টি ফোল্ডার যোগ হয়েছে`); V.qbuni();
  };
  const ck = (t2, r) => `<input type="checkbox" class="qbx-ck" data-t="${t2}" data-id="${r.id}" aria-label="বাছুন">`;
  $("#fl").innerHTML = subs.length ? subs.map((r) => `<div class="item qbx">${ck("f", r)}<span><b>${esc((r.icon || "📁") + " " + r.name)}</b>${qbAcc(r, cm)}<small>${bn(all.filter((x) => x.parent_id === r.id).length)}টি সাব-ফোল্ডার · ${bn(pcount(r.id))}টি প্রশ্নপত্র</small></span><div class="acts"><button class="btn sm" data-a="open" data-id="${r.id}">খুলুন →</button>${qbFlag(r, "is_published")}<button class="btn g sm" data-a="edit" data-id="${r.id}">এডিট</button><button class="btn d sm" data-a="del" data-id="${r.id}">মুছুন</button></div></div>`).join("") : empty(cur ? "এই ফোল্ডারে এখনো সাব-ফোল্ডার নেই।" : "এই উইংয়ে এখনো কোনো ফোল্ডার নেই। উপরের “নতুন ফোল্ডার” চাপুন।");
  $("#fl").onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const r = subs.find((x) => x.id === b.dataset.id), a = b.dataset.a;
    if (a === "open") return qbGo(wing, r.id);
    if (a === "edit") return open(r);
    if (a === "del") { if (!confirm(`"${r.name}" ফোল্ডার, এর সব সাব-ফোল্ডার, প্রশ্নপত্র ও প্রশ্ন মুছে যাবে। নিশ্চিত?`)) return; await q(sb.from("qb_folders").delete().eq("id", r.id)); }
    if (a === "flag") await q(sb.from("qb_folders").update({ is_published: !r.is_published }).eq("id", r.id));
    V.qbuni();
  };
  if (cur) {
    $("#pl").innerHTML = here.length ? here.map((r) => { const c = qn(r); return `<div class="item qbx">${ck("p", r)}<span><b>${esc(r.title)}</b>${qbAcc(r, cm)}<small>${r.year ? bn(r.year).replace(/,/g, "") + " · " : ""}${bn(c)}টি প্রশ্ন · ${bn(r.duration_min)} মিনিট${c ? "" : " · ⚠ প্রশ্ন যোগ হয়নি"}</small></span><div class="acts"><button class="btn sm" data-a="qs" data-id="${r.id}">📝 প্রশ্ন (${bn(c)})</button>${qbFlag(r, "is_published")}<button class="btn g sm" data-a="qs" data-id="${r.id}">এডিট</button><button class="btn d sm" data-a="del" data-id="${r.id}">মুছুন</button></div></div>`; }).join("") : empty("এই ফোল্ডারে এখনো প্রশ্নপত্র নেই। “প্রশ্নপত্র + প্রশ্ন একসাথে যোগ” চাপুন।");
    $("#pl").onclick = async (e) => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      const r = here.find((x) => x.id === b.dataset.id), a = b.dataset.a;
      if (a === "qs") return qbGo(wing, cur.id, r.id);
      if (a === "del") { if (!confirm(`"${r.title}" ও এর সব প্রশ্ন মুছে যাবে। নিশ্চিত?`)) return; await q(sb.from("qb_papers").delete().eq("id", r.id)); }
      if (a === "flag") { if (!r.is_published && !qn(r)) return toast("আগে প্রশ্ন যোগ করুন", true); await q(sb.from("qb_papers").update({ is_published: !r.is_published }).eq("id", r.id)); }
      V.qbuni();
    };
  }
  // একসাথে প্রবেশাধিকার
  const bar = pane().querySelector(".qbx-bulk");
  if (bar) {
    const picked = () => $$(".qbx-ck:checked").map((c) => ({ t: c.dataset.t, id: c.dataset.id }));
    $("#ckall").onchange = (e) => $$(".qbx-ck").forEach((c) => (c.checked = e.target.checked));
    bar.onclick = async (e) => {
      const b = e.target.closest("[data-b]"); if (!b) return;
      const sel = picked(); if (!sel.length) return toast("আগে নিচের তালিকা থেকে ফোল্ডার/প্রশ্নপত্র টিক দিন", true);
      const cid = $("#bc").value;
      if (b.dataset.b !== "open" && !cid) return toast("কোন কোর্স তা বাছুন", true);
      const patch = b.dataset.b === "open" ? { is_free: true, course_id: null } : { is_free: b.dataset.b === "free", course_id: cid };
      if (await qbBulk(sel, patch)) { toast(`${bn(sel.length)}টির প্রবেশাধিকার বদলেছে`); V.qbuni(); }
    };
  }
}

// ৩) প্রশ্নপত্রের তথ্য + অনেক প্রশ্ন একসাথে পেস্ট (লাইভ প্রিভিউসহ)
const SUBJ_LINE = /^\s*(?:বিষয়|বিভাগ|subject)\s*[:ঃ\-]\s*(.+?)\s*$/i;
function qbParse(text) {
  const out = []; let subj = null, buf = [];
  const flush = () => { if (buf.join("").trim()) MCQ.parse(buf.join("\n")).forEach((x) => out.push({ ...x, subject: subj })); buf = []; };
  for (const line of String(text || "").replace(/\r/g, "").split("\n")) { const m = SUBJ_LINE.exec(line); if (m && !/^\s*[0-9০-৯]/.test(line)) { flush(); subj = m[1]; } else buf.push(line); }
  flush(); return out;
}
function qbSerialize(rows) {
  const blocks = []; let last = Symbol(), cur = [];
  const flush = () => { if (cur.length) blocks.push((last ? `বিষয়: ${last}\n` : "") + MCQ.serialize(cur)); cur = []; };
  rows.forEach((o) => { const s = o.subject || ""; if (s !== last) { flush(); last = s; } cur.push({ q: o.question, o: o.options, a: o.answer, e: o.explanation }); });
  flush(); return blocks.join("\n\n");
}

const SUBJS = ["বাংলা", "ইংরেজি", "সাধারণ জ্ঞান", "গণিত", "বিজ্ঞান", "ICT", "মানসিক দক্ষতা", "বাংলাদেশ বিষয়াবলি", "আন্তর্জাতিক বিষয়াবলি", "নার্সিং বিষয়"];
// "বিষয়: …" লাইন থাকা লেখাকে বিষয়-ঘরে ভাগ করে (পেস্ট করা পুরো ফাইল থেকে দ্রুত ঘর বানাতে)
function qbBlocksFromText(text, nb) {
  const out = []; let subj = "", buf = [];
  const flush = () => { if (buf.join("").trim()) out.push(nb(subj, buf.join("\n").trim())); buf = []; };
  for (const line of String(text || "").replace(/\r/g, "").split("\n")) { const m = SUBJ_LINE.exec(line); if (m && !/^\s*[0-9০-৯]/.test(line)) { flush(); subj = m[1]; } else buf.push(line); }
  flush(); return out.length ? out : [nb()];
}

async function qbPaper(t) {
  const isNew = qbS.p === "new";
  const [papers, old, all, courses] = await Promise.all([isNew ? [] : q(sb.from("qb_papers").select("*").eq("id", qbS.p)), isNew ? [] : q(sb.from("qb_questions").select("*").eq("paper_id", qbS.p).order("sort_order")), q(sb.from("qb_folders").select("*")), qbCourses()]);
  if (t !== turn) return;
  const paper = papers[0] || null;
  if (!isNew && !paper) return qbGo();
  const fid = paper ? paper.folder_id : qbS.f, chain = qbChain(all, fid), wing = chain[0]?.wing || qbS.w, [wic, wnm] = QW[wing] || QW.university;
  const inherit = [...chain].reverse().find((f) => f.course_id);
  const parts = [["সব উইং", {}], [`${wic} ${wnm}`, { w: wing }], ...chain.map((x, i) => [esc(x.name), { w: wing, f: x.id }]), [esc(paper ? paper.title : "নতুন প্রশ্নপত্র"), null]];
  const backTo = () => qbGo(wing, fid);
  const PFI = [["title", "প্রশ্নপত্রের নাম * (যেমন: ২০১০ বা ২০২৩-২৪ সেশন)"], ["year", "সাল", "number"], ["session", "সেশন (২০০৯-১০)"], ["duration_min", "সময় (মিনিট)", "number"], ["negative_mark", "ভুল উত্তরে কাটা (যেমন ০.২৫)", "number"], ["full_marks", "পূর্ণমান", "number"], ["pdf_url", "প্রশ্নের PDF (ঐচ্ছিক)", "file"], ["solution_url", "সমাধান PDF (ঐচ্ছিক)", "file"], ["sort_order", "ক্রম", "number"], ...qbAccFields(courses), ["is_published", "শিক্ষার্থীদের দেখাবে", "check"]];
  const v = paper ? { ...paper, is_free: paper.is_free === false ? "0" : "1" } : { duration_min: 60, negative_mark: 0.25, is_published: true, is_free: "1", course_id: "" };
  pane().innerHTML = `<div class="head"><h1>${isNew ? "⚡ নতুন প্রশ্নপত্র + প্রশ্ন" : esc(paper.title)}</h1><button class="btn g" id="back">← ফোল্ডারে ফিরুন</button></div>${qbCrumb(parts)}
<div class="card"><h3>প্রশ্নপত্রের তথ্য</h3><div class="fields">${PFI.map((f) => field(f, v[f[0]])).join("")}</div>${inherit ? `<p class="mute" style="margin-top:8px">ℹ️ “${esc(inherit.name)}” ফোল্ডার ${inherit.is_free === false ? "পেইড (🔒)" : "কোর্সে যুক্ত (🔗)"}, তাই এখানে আলাদা কিছু না দিলেও এই প্রশ্নপত্র ওই ফোল্ডারের নিয়মেই চলবে।</p>` : ""}</div>
<div class="card qcard"><h3>প্রশ্ন যোগ করুন — বিষয় ধরে${old.length ? ` <small class="mute">(এখন ${bn(old.length)}টি প্রশ্ন আছে)</small>` : ""}</h3>
<p class="sub">প্রতিটি <b>বিষয়ের</b> জন্য আলাদা ঘর: বিষয়ের নাম (বাংলা, ইংরেজি, GK, গণিত…) লিখে ওই বিষয়ের প্রশ্নগুলো পেস্ট করুন। শিক্ষার্থীর কাছে প্রতিটি বিষয়ে প্রশ্ন নম্বর <b>১, ২, ৩, ৪…</b> আবার নতুন করে শুরু হবে। উত্তর লাইনে "উত্তর: খ" লিখুন, অথবা সঠিক অপশনের পাশে ✓ দিন। বিষয় ছাড়া একটাই প্রশ্নপত্র হলে নাম ফাঁকা রেখে একটি ঘরেই পেস্ট করুন।</p>
${old.length ? `<div class="qbx-modes"><label><input type="radio" name="md" value="add" checked><span>➕ আগের প্রশ্নের নিচে নতুন প্রশ্ন যোগ করুন</span></label><label><input type="radio" name="md" value="rep"><span>✏️ সব প্রশ্ন এডিট করুন / বদলে দিন</span></label></div>` : ""}
<div class="qbx-top"><button type="button" class="btn g sm" id="sample">📋 নমুনা ফরম্যাট</button><label class="btn g sm" style="cursor:pointer">📂 ফাইল থেকে লোড (.txt / .csv)<input type="file" id="tf" accept=".txt,.csv,.tsv,text/plain" hidden></label><button type="button" class="btn g sm" id="clr">🧹 সব পরিষ্কার</button></div>
<datalist id="sj">${SUBJS.map((x) => `<option value="${x}">`).join("")}</datalist>
<div id="blocks"></div><button type="button" class="btn o" id="addb">+ নতুন বিষয় যোগ</button>
<div id="preview"></div>
<div class="row-btns" style="margin-top:16px"><button class="btn o" id="save">${isNew ? "প্রশ্নপত্র ও প্রশ্ন সেভ করুন" : "সেভ করুন"}</button><button class="btn g" id="back2">বাতিল</button></div></div>`;
  let list = [], dirty = false, wait, bid = 0;
  const nb = (subject = "", text = "") => ({ id: ++bid, subject, text });
  const groupOld = () => { const g = []; old.forEach((o) => { const sj = o.subject || ""; let b = g[g.length - 1]; if (!b || b.subject !== sj) { b = { subject: sj, rows: [] }; g.push(b); } b.rows.push(o); }); return g.map((b) => nb(b.subject, MCQ.serialize(b.rows.map((o) => ({ q: o.question, o: o.options, a: o.answer, e: o.explanation }))))); };
  const bufs = { add: [nb()], rep: old.length ? groupOld() : [nb()] };
  let blocks = old.length ? bufs.add : bufs.rep;
  const mode = () => (old.length ? $$("input[name=md]").find((r) => r.checked).value : "rep");
  // সব ব্লক থেকে প্রশ্ন বের করা: বিষয় অনুযায়ী (প্রথম আসার ক্রমে) সাজিয়ে, প্রতি বিষয়ে ১ থেকে নম্বর
  const collect = () => {
    const order = [], map = {};
    blocks.forEach((b, bi) => qbParse(b.text).forEach((x) => { const sj = (x.subject || b.subject || "").trim(); if (!(sj in map)) { map[sj] = []; order.push(sj); } map[sj].push({ ...x, subject: sj || null, _b: bi }); }));
    list = []; order.forEach((sj) => map[sj].forEach((x, i) => list.push({ ...x, _n: i + 1 })));
  };
  const qHtml = (p) => `<div class="sbk-q"><h4>${bn(p._n)}. ${esc(p.q)}</h4>${p.o.map((o, k) => `<div class="opt ${k === p.a ? "ok" : ""}"><i>${LETTER[k] || k + 1}</i>${esc(o)}</div>`).join("")}${p.e ? `<p class="note">${esc(p.e)}</p>` : ""}${p.error ? `<p class="msg">⚠ ${p.error}</p>` : ""}</div>`;
  const preview = () => {
    collect();
    blocks.forEach((b, bi) => { const el = pane().querySelector(`[data-pv="${b.id}"]`); if (!el) return; const mine = list.filter((x) => x._b === bi), bad = mine.filter((x) => x.error).length;
      el.querySelector(".cnt").innerHTML = mine.length ? `<span class="chip ok">${bn(mine.length - bad)}টি ঠিক</span>${bad ? ` <span class="chip bad">${bn(bad)}টি সমস্যা</span>` : ""}` : '<span class="mute">কোনো প্রশ্ন নেই</span>';
      el.querySelector(".pv").innerHTML = mine.length ? `<details ${bad ? "open" : ""}><summary>প্রিভিউ দেখুন (${bn(mine.length)}টি)</summary>${mine.map(qHtml).join("")}</details>` : ""; });
    const bad = list.filter((p) => p.error).length, subs = new Set(list.map((x) => x.subject || "")).size;
    $("#preview").innerHTML = `<div class="sbk-tot"><b>মোট:</b><span class="chip ok">${bn(list.length - bad)}টি প্রশ্ন</span><span class="chip wait">${bn(blocks.length)}টি ঘর · ${bn(subs)}টি বিষয়</span>${bad ? `<span class="chip bad">সমস্যা ${bn(bad)}টি</span>` : ""}${mode() === "add" && old.length ? `<span class="chip wait">সব মিলিয়ে হবে ${bn(old.length + list.length)}টি</span>` : ""}</div>`;
  };
  const renderBlocks = () => {
    $("#blocks").innerHTML = blocks.map((b, i) => `<div class="sbk" data-pv="${b.id}" data-i="${i}"><div class="sbk-h"><span class="sbk-n">${bn(i + 1)}</span><input class="bs" list="sj" placeholder="বিষয়ের নাম (যেমন: বাংলা)" value="${esc(b.subject)}"><span class="cnt"></span><button type="button" class="btn g sm" data-m="up" ${i ? "" : "disabled"}>↑</button><button type="button" class="btn g sm" data-m="dn" ${i < blocks.length - 1 ? "" : "disabled"}>↓</button><button type="button" class="btn d sm" data-m="rm">✕ মুছুন</button></div><textarea class="bt" placeholder="১. বাংলাদেশের রাজধানী কোনটি?&#10;ক) ঢাকা&#10;খ) খুলনা&#10;গ) রাজশাহী&#10;ঘ) সিলেট&#10;উত্তর: ক&#10;ব্যাখ্যা: ঢাকা বাংলাদেশের রাজধানী।">${esc(b.text)}</textarea><div class="pv sbk-pv"></div></div>`).join("");
    preview();
  };
  const find = (el) => blocks.find((b) => String(b.id) === el.closest(".sbk").dataset.pv);
  $("#blocks").oninput = (e) => { const b = find(e.target); if (!b) return; dirty = true; if (e.target.classList.contains("bs")) b.subject = e.target.value; else { b.text = e.target.value; } clearTimeout(wait); wait = setTimeout(preview, 250); };
  $("#blocks").onclick = (e) => { const m = e.target.closest("[data-m]"); if (!m) return; const i = +m.closest(".sbk").dataset.i; dirty = true;
    if (m.dataset.m === "rm") { if (blocks[i].text.trim() && !confirm("এই বিষয়ের সব লেখা মুছে যাবে। নিশ্চিত?")) return; blocks.splice(i, 1); if (!blocks.length) blocks.push(nb()); }
    else { const j = m.dataset.m === "up" ? i - 1 : i + 1; [blocks[i], blocks[j]] = [blocks[j], blocks[i]]; }
    renderBlocks(); };
  $("#addb").onclick = () => { blocks.push(nb()); dirty = true; renderBlocks(); const t = $$("#blocks .bs"); t[t.length - 1].focus(); };
  $$("input[name=md]").forEach((r) => (r.onchange = () => { const prev = r.value === "add" ? "rep" : "add"; bufs[prev] = blocks; blocks = bufs[r.value]; renderBlocks(); }));
  $("#sample").onclick = () => { if (blocks.some((b) => b.text.trim()) && !confirm("নমুনা বসালে এখনকার লেখা বদলে যাবে। বসাবেন?")) return; blocks = qbBlocksFromText(QB_SAMPLE, nb); if (old.length) bufs[mode()] = blocks; dirty = true; renderBlocks(); };
  $("#clr").onclick = () => { if (blocks.some((b) => b.text.trim()) && !confirm("সব ঘরের লেখা মুছে যাবে। নিশ্চিত?")) return; blocks = [nb()]; if (old.length) bufs[mode()] = blocks; renderBlocks(); };
  $("#tf").onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const tx = (await f.text()).replace(/^\uFEFF/, ""), add = qbBlocksFromText(tx, nb); const last = blocks[blocks.length - 1]; blocks = last && !last.text.trim() && !last.subject.trim() ? [...blocks.slice(0, -1), ...add] : [...blocks, ...add]; if (old.length) bufs[mode()] = blocks; dirty = true; renderBlocks(); e.target.value = ""; toast("ফাইল থেকে লেখা এসেছে"); };
  renderBlocks();
  const leave = () => { if (!dirty || confirm("সেভ না করে ফিরে যাবেন?")) backTo(); };
  $("#back").onclick = leave; $("#back2").onclick = leave;
  pane().querySelector(".crumbs").onclick = (e) => { const a = e.target.closest("a[data-i]"); if (!a) return; e.preventDefault(); if (dirty && !confirm("সেভ না করে ফিরে যাবেন?")) return; const s = parts[+a.dataset.i][1]; qbGo(s.w, s.f, s.p); };
  $("#save").onclick = async () => {
    preview();
    const o = readFields(PFI); if (!o.title) return toast("প্রশ্নপত্রের নাম দিন", true);
    if (!qbAccRead(o)) return;
    const bad = list.findIndex((p) => p.error); if (bad >= 0) return toast(`${bn(bad + 1)} নম্বর প্রশ্নে সমস্যা: ${list[bad].error}`, true);
    const md = mode(), keep = md === "add" ? old.length : 0, total = keep + list.length;
    if (o.is_published && !total) return toast("প্রকাশ করতে অন্তত একটি প্রশ্ন দিন", true);
    Object.assign(o, { duration_min: Math.round(o.duration_min || 60), negative_mark: o.negative_mark ?? 0, sort_order: o.sort_order ?? 0, year: o.year ? Math.round(o.year) : null });
    $("#save").disabled = true;
    try {
      const saved = await qbSave("qb_papers", paper?.id, o, { folder_id: fid });
      const pid = paper?.id || saved?.id;
      if (!pid) throw new Error("প্রশ্নপত্র সেভ হয়নি");
      if (list.length || md === "rep") {
        let start = 0;
        if (md === "rep") await q(sb.from("qb_questions").delete().eq("paper_id", pid));
        else start = old.reduce((m, x) => Math.max(m, x.sort_order || 0), 0);
        const rows = list.map((p, i) => ({ paper_id: pid, question: p.q, options: p.o, answer: p.a, explanation: p.e || null, subject: p.subject || null, sort_order: start + i + 1 }));
        for (let i = 0; i < rows.length; i += 200) await q(sb.from("qb_questions").insert(rows.slice(i, i + 200)));
      }
    } catch (e) { $("#save").disabled = false; return toast(e.message || "সেভ হয়নি", true); }
    toast(list.length ? `${bn(list.length)}টি প্রশ্ন সেভ হয়েছে` : "সেভ হয়েছে"); dirty = false; backTo();
  };
}
