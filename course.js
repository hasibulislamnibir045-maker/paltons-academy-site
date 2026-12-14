const id = param("id");
let O, C, G, S, M, QB = { f: [], p: [] }, CAT = {}, done = new Set(), exams = [], cur = null, mode = "video", cal = null, picked = null, sig = "";
const WK = { job: ["Job", "💼", "জব প্রস্তুতি"], university: ["Univ", "🎓", "বিশ্ববিদ্যালয়"], nursing: ["Nurs", "🩺", "নার্সিং"] };
const wingKey = (c) => Object.keys(WK).find((k) => String(c.wings?.name || "").startsWith(WK[k][0])) || "";
const driveId = (u) => (/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/.exec(u || "") || [])[1];
const isPdf = (u) => /\.pdf(?:[?#]|$)/i.test(u || "");
const pdfSrc = (u) => driveId(u) ? `https://drive.google.com/file/d/${driveId(u)}/preview` : isPdf(u) ? `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(u)}` : "";
const pdfDown = (u) => driveId(u) ? `https://drive.google.com/uc?export=download&id=${driveId(u)}` : u;
const rpdf = (u) => url(u) ? `<div class="rpdf"><div class="rp-h"><i>📄</i><span><b>রুটিন PDF</b><small>পুরো কোর্সের ক্লাস রুটিন দেখুন বা ডাউনলোড করুন</small></span><span class="row-btns">${pdfSrc(u) ? '<button type="button" class="btn sm" id="rpT">👁 দেখুন</button>' : ""}<a class="btn o sm" target="_blank" rel="noopener" href="${esc(pdfDown(u))}">⬇ ডাউনলোড</a></span></div><div class="rp-v" id="rpV" hidden></div></div>` : "";
const todayKey = () => new Date().toLocaleDateString("en-CA");
const KIND = { class: "🎬", exam: "📝", notice: "📢", holiday: "🌴" };
const KCOL = { class: "#16a34a", exam: "#dc2626", notice: "#7c3aed", holiday: "#64748b" };
const STATE = { changed: ["পরিবর্তিত", "wait"], cancelled: ["বাতিল", "bad"] };

async function load(quiet) {
  const [c, g, s, m] = await Promise.all([sb.from("courses").select("*,wings(name)").eq("id", id).maybeSingle(), sb.rpc("get_course", { p_course: id }), settings(), me()]);
  O = (await sb.rpc("public_overview")).data?.[id];
  if (!c.data) { $("#app").innerHTML = empty("কোর্স পাওয়া যায়নি।", '<a class="btn" href="index.html#courses">কোর্স তালিকা</a>'); return; }
  C = c.data; G = g.data || { lessons: [] }; S = s; M = m;
  if (M) {
    const [p, x] = await Promise.all([sb.from("lesson_progress").select("lesson_id"), sb.rpc("list_exams")]);
    done = new Set((p.data || []).map((r) => r.lesson_id));
    exams = (x.data || []).filter((e) => e.course_id === id);
  }
  try {
    const [ce, qf, qp] = await Promise.all([sb.from("exams").select("id,category").eq("course_id", id), sb.from("qb_folders").select("id,name,icon,wing,is_free,course_id").eq("course_id", id).eq("is_published", true), sb.from("qb_papers").select("id,title,year,duration_min,is_free,course_id,q_count,folder_id").eq("course_id", id).eq("is_published", true)]);
    CAT = Object.fromEntries((ce.data || []).map((x) => [x.id, x.category])); QB = { f: qf.data || [], p: qp.data || [] };
  } catch (e) { /* update-14 চালানো হয়নি */ }
  const now = JSON.stringify([C, G, O, QB, CAT, [...done], exams.map((e) => e.id)]);
  if (quiet && now === sig) return;
  sig = now; draw();
}

function sideBox() {
  if (G.access) return '<div class="note">✅ আপনি এই কোর্সে যুক্ত আছেন। সব ক্লাস ও পরীক্ষা খোলা।</div><a class="btn w" href="dashboard.html">আমার প্রোফাইল</a>';
  if (G.status === "pending") return '<div class="note">⏳ আপনার ভর্তির আবেদন অ্যাডমিন অনুমোদনের অপেক্ষায় আছে। অনুমোদনের পর এই কোর্সের সব ক্লাস ও নোট খুলে যাবে।</div>';
  if (!M) return `<a class="btn o w" href="login.html?next=${encodeURIComponent("course.html?id=" + id)}">লগইন করে ভর্তি হন</a>`;
  if (fee(C) <= 0) return '<button class="btn o w" id="go">ভর্তির আবেদন করুন (ফ্রি)</button><p class="msg" id="er"></p>';
  if (!S.bkash_number) return '<div class="note">অনলাইন পেমেন্ট এখনো চালু হয়নি। ভর্তির জন্য যোগাযোগ করুন।</div><a class="btn w" href="apply.html">ভর্তি আবেদন করুন</a>';
  return `${G.status === "rejected" ? '<div class="note">আগের পেমেন্ট যাচাই হয়নি। সঠিক TrxID দিয়ে আবার জমা দিন।</div>' : ""}
<div class="note">bKash <b>Send Money</b>: <b>${esc(S.bkash_number)}</b><br>টাকা: <b>৳${bn(fee(C))}</b></div>
<label for="trx">TrxID</label><input id="trx"><label for="ph">যে bKash নম্বর থেকে পাঠিয়েছেন</label><input id="ph" type="tel" placeholder="01XXXXXXXXX">
<p class="msg" id="er"></p><button class="btn o w" id="go">পেমেন্ট জমা দিন</button>`;
}

function inside(ls) {
  const notes = O ? O.notes : ls.filter((l) => l.notes_url).length;
  const box = (ic, v, l) => `<div class="cx-st"><i>${ic}</i><b>${v}</b><span>${l}</span></div>`;
  return `<div class="cx-sts">${box("🎬", bn(O ? O.done : ls.length), "ক্লাস হয়েছে")}${O?.total ? box("⏳", bn(Math.max(0, O.total - (O.done || 0))), "বাকি আছে") : ""}${box("📄", bn(notes), "PDF / নোট")}${box("📝", bn((O ? O.exams.length : 0) + QB.p.length), "পরীক্ষা ও প্রশ্ন")}${box("👥", bn(O ? O.students : 0), "শিক্ষার্থী")}</div>
<div class="cx-in"><h3>এই কোর্সে যা যা আছে</h3><ul>
<li><i>🎬</i><span><b>ভিডিও ক্লাস</b><small>${bn(ls.length)}টি লেসন · প্রতিটিতে ভিডিও ও নোট</small></span></li>
<li><i>📄</i><span><b>PDF নোট</b><small>লেসন ধরে ধরে PDF — এখানেই পড়া যায়, ডাউনলোডও করা যায়</small></span></li>
<li><i>📝</i><span><b>পরীক্ষা</b><small>${O?.exams.length ? bn(O.exams.length) + "টি পরীক্ষা (MCQ ও লিখিত)" : "কোর্সের পরীক্ষা শীঘ্রই"}</small></span></li>
<li><i>🗓️</i><span><b>ক্লাস রুটিন</b><small>ক্যালেন্ডারে ক্লাস ও পরীক্ষার তারিখ</small></span></li></ul></div>`;
}

function calHtml() {
  const R = (O?.routine || []).filter((r) => r.date);
  if (!cal) { const f = R.find((r) => r.date >= todayKey()) || R[0]; const d = f ? new Date(f.date + "T00:00") : new Date(); cal = new Date(d.getFullYear(), d.getMonth(), 1); }
  const y = cal.getFullYear(), m = cal.getMonth(), lead = (cal.getDay() + 1) % 7, days = new Date(y, m + 1, 0).getDate(), t = todayKey();
  const key = (n) => `${y}-${String(m + 1).padStart(2, "0")}-${String(n).padStart(2, "0")}`;
  let cells = "<span></span>".repeat(lead);
  for (let n = 1; n <= days; n++) {
    const k = key(n), has = R.filter((r) => r.date === k), kinds = [...new Set(has.map((r) => r.kind))];
    const dots = has.length ? `<u>${kinds.slice(0, 4).map((x) => `<b style="background:${KCOL[x] || "#2563eb"}"></b>`).join("")}</u>${has.length > 1 ? `<em>${bn(has.length)}</em>` : ""}` : "";
    cells += `<button data-d="${k}" class="${k === t ? "today " : ""}${k === picked ? "pick " : ""}${has.length ? "has" : ""}" aria-label="${k}">${bn(n)}${dots}</button>`;
  }
  const upcoming = R.filter((r) => r.date >= t).sort((a, b) => a.date.localeCompare(b.date) || String(a.time).localeCompare(String(b.time)));
  const list = picked ? R.filter((r) => r.date === picked) : upcoming.slice(0, 8);
  const row = (r) => `<div class="cx-ev ${r.status === "cancelled" ? "x" : ""}"><i style="background:${KCOL[r.kind] || "#2563eb"}1f;color:${KCOL[r.kind] || "#2563eb"}">${KIND[r.kind] || "📌"}</i><span><b>${esc(r.title)}</b><small>${new Date(r.date + "T00:00").toLocaleDateString("bn-BD", { weekday: "long", day: "numeric", month: "long" })}${r.time ? " · " + esc(r.time) : ""}</small></span>${STATE[r.status] ? `<span class="chip ${STATE[r.status][1]}">${STATE[r.status][0]}</span>` : ""}</div>`;
  return `<div class="cx-cal"><div class="cx-calh"><button data-m="-1" aria-label="আগের মাস">‹</button><b>${cal.toLocaleDateString("bn-BD", { month: "long", year: "numeric" })}</b><button data-m="1" aria-label="পরের মাস">›</button></div>
<div class="cx-g">${["শনি", "রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র"].map((d) => `<em>${d}</em>`).join("")}${cells}</div>
<div class="cx-leg"><span><b style="background:#16a34a"></b>ক্লাস</span><span><b style="background:#dc2626"></b>পরীক্ষা</span><span><b style="background:#7c3aed"></b>নোটিশ</span></div></div>
<div class="cx-ag"><h4>${picked ? "ওই দিনের রুটিন" : "আসন্ন রুটিন"}</h4>${list.length ? list.map(row).join("") : empty(R.length ? "এই দিনে কিছু নেই।" : "রুটিন শীঘ্রই দেওয়া হবে।")}</div>`;
}
function drawCal() {
  const el = $("#cxCal"); if (!el) return;
  el.innerHTML = calHtml();
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.m) { cal = new Date(cal.getFullYear(), cal.getMonth() + +b.dataset.m, 1); picked = null; }
    else if (b.dataset.d) picked = picked === b.dataset.d ? null : b.dataset.d;
    drawCal();
  };
}

function examsHtml() {
  const open = new Set(exams.map((x) => x.id)), all = O?.exams || [], member = !!G.access;
  const cat = (x) => x.category || CAT[x.id] || (exams.find((e) => e.id === x.id) || {}).category;
  const grp = (x) => (x.kind === "written" ? "written" : cat(x) === "model" ? "model" : "mcq");
  const G3 = [["mcq", "📝", "এক্সাম ব্যাচ", "#2563eb"], ["written", "✍️", "লিখিত ব্যাচ", "#db2777"], ["model", "🧪", "মডেল টেস্ট", "#ea580c"]];
  const card = (x, ic, c) => { const ok = open.has(x.id), meta = `${x.kind === "written" ? "লিখিত" : "MCQ"}${x.starts_at ? " · " + day(x.starts_at) : ""}`; return ok ? `<a class="cx-xc" style="--c:${c}" href="exam.html?id=${x.id}"><i>${ic}</i><span><b>${esc(x.title)}</b><small>${meta}</small></span><em class="btn sm">পরীক্ষা দিন</em></a>` : `<div class="cx-xc lk" style="--c:${c}"><i>${ic}</i><span><b>${esc(x.title)}</b><small>${meta}</small></span><em class="chip">🔒 ${member ? "শীঘ্রই খুলবে" : "ভর্তি হয়ে আনলক করুন"}</em></div>`; };
  const ex = G3.map(([k, ic, nm, c]) => { const rows = all.filter((x) => grp(x) === k); return rows.length ? `<h3 class="cx-gh" style="--c:${c}">${ic} ${nm} <small>${bn(rows.length)}টি</small></h3><div class="cx-xg">${rows.map((x) => card(x, ic, c)).join("")}</div>` : ""; }).join("");
  const qbHtml = QB.f.length || QB.p.length ? `<h3 class="cx-gh" style="--c:#7c3aed">🗂 প্রশ্নব্যাংক <small>${bn(QB.f.length + QB.p.length)}টি</small></h3><div class="cx-xg">${QB.f.map((f) => `<a class="cx-xc" style="--c:#7c3aed" href="qbank.html?w=${esc(f.wing)}&f=${f.id}"><i>${esc(f.icon || "📁")}</i><span><b>${esc(f.name)}</b><small>ফোল্ডার · ${f.is_free === false && !member ? "🔒 পেইড" : "🔓 খোলা"}</small></span><em class="btn sm">খুলুন</em></a>`).join("")}${QB.p.map((p) => { const lk = p.is_free === false && !member; return `<div class="cx-xc ${lk ? "lk" : ""}" style="--c:#7c3aed"><i>📝</i><span><b>${esc(p.title)}</b><small>${p.year ? bn(p.year).replace(/,/g, "") + " · " : ""}${bn(p.q_count || 0)}টি প্রশ্ন${lk ? " · 🔒 পেইড" : ""}</small></span>${lk ? '<em class="chip">ভর্তি হয়ে আনলক করুন</em>' : `<span class="cx-xb"><a class="btn sm" href="qpaper.html?id=${p.id}&mode=read">পড়ুন</a><a class="btn o sm" href="qpaper.html?id=${p.id}&mode=practice">অনুশীলন</a></span>`}</div>`; }).join("")}</div>` : "";
  if (!ex && !qbHtml) return "";
  return `<section class="cx-sec"><h2>পরীক্ষা ও প্রশ্নব্যাংক</h2>${ex}${qbHtml}</section>`;
}

function viewer(L) {
  if (!L) return `<div class="player"><p>${(G.lessons || []).length ? "ক্লাস দেখতে একটি লেসন বেছে নিন" : "লেসন শীঘ্রই যোগ হবে"}</p></div>`;
  const vid = embed(L.video_url), psrc = pdfSrc(L.notes_url), hasN = !!url(L.notes_url), hasV = !!url(L.video_url);
  if (mode === "pdf" && hasN) {
    return `<div class="player cx-pdf">${psrc ? `<iframe src="${esc(psrc)}" title="${esc(L.title)} — PDF"></iframe>` : `<div class="cx-nopv"><p>📄 এই ফাইলটি এখানে প্রিভিউ হবে না।</p><a class="btn o" target="_blank" rel="noopener" href="${esc(L.notes_url)}">নতুন ট্যাবে খুলুন</a></div>`}</div>
<div class="cx-pbar"><a class="btn g sm" target="_blank" rel="noopener" href="${esc(L.notes_url)}">↗ নতুন ট্যাবে খুলুন</a><a class="btn g sm" target="_blank" rel="noopener" href="${esc(pdfDown(L.notes_url))}" download>⬇ ডাউনলোড</a></div>`;
  }
  return `<div class="player">${vid ? `<iframe src="${esc(vid)}" title="${esc(L.title)}" allowfullscreen></iframe>` : hasV ? `<div class="cx-nopv"><p>▶ ভিডিওটি এখানে চালানো যাচ্ছে না।</p><a class="btn o" target="_blank" rel="noopener" href="${esc(L.video_url)}">ক্লাস খুলুন</a></div>` : `<p>এই লেসনে ভিডিও নেই${hasN ? " — নিচের PDF বাটনে চাপুন" : ""}</p>`}</div>`;
}

function lessonRow(l, i) {
  const hasV = !!url(l.video_url), hasN = !!url(l.notes_url), on = l.id === cur;
  const b = (m, ic, t, has) => l.locked ? `<span class="cx-b off" title="কোর্সে ভর্তি হলে খুলবে">🔒 ${t}</span>` : has ? `<button class="cx-b ${on && mode === m ? "on" : ""}" data-l="${l.id}" data-m="${m}">${ic} ${t}</button>` : `<span class="cx-b off">${t} নেই</span>`;
  return `<div class="cx-l ${on ? "on" : ""} ${l.locked ? "lk" : ""}"><span class="cx-n">${l.locked ? "🔒" : done.has(l.id) ? "✅" : bn(i + 1)}</span><div class="cx-lt"><b>${esc(l.title)}</b>${l.is_preview && !G.access ? '<span class="chip ok">ফ্রি প্রিভিউ</span>' : ""}</div><div class="cx-lb">${b("video", "▶", "ভিডিও", hasV)}${b("pdf", "📄", "PDF / নোট", hasN)}</div></div>`;
}

function draw() {
  const ls = G.lessons || [], wk = wingKey(C), wi = WK[wk] || ["", "📚", C.wings?.name || "কোর্স"];
  if (!ls.some((l) => l.id === cur)) { cur = (ls.find((l) => !l.locked && !done.has(l.id)) || ls.find((l) => !l.locked))?.id || null; mode = "video"; }
  const L = ls.find((l) => l.id === cur);
  const n = ls.filter((l) => done.has(l.id)).length, pct = ls.length ? Math.round(n / ls.length * 100) : 0;
  $("#app").innerHTML = `<section class="cx-hero ${wk}"><a class="cx-back" href="${wk ? "wing.html?w=" + wk : "courses.html"}">← ${esc(wi[2])}</a><div class="cx-hi"><span class="cx-ic">${wi[1]}</span><div><small>${esc(C.wings?.name || "")}</small><h1>${esc(C.title)}</h1><p>${esc(C.short_description || "")}</p>
<div class="cx-chips">${C.duration ? `<span>⏱ ${esc(C.duration)}</span>` : ""}<span>🎬 ${bn(ls.length)}টি লেসন</span>${O ? `<span>👥 ${bn(O.students)} শিক্ষার্থী</span>` : ""}<span>${fee(C) ? "💳 পেইড কোর্স" : "🎁 ফ্রি কোর্স"}</span></div></div></div>${G.access && ls.length ? `<div class="cx-pr"><div class="progress"><i style="width:${pct}%"></i></div><small>আপনার অগ্রগতি ${bn(pct)}%</small></div>` : ""}</section>
<div class="cx ${wk}"><div class="cx-main">
<div id="cxView">${viewer(L)}</div>
${L ? `<div class="cx-cur"><b>${esc(L.title)}</b>${M && G.access ? `<button class="btn sm" id="done">${done.has(cur) ? "✓ সম্পন্ন" : "সম্পন্ন চিহ্নিত করুন"}</button>` : ""}</div>` : ""}
<section class="cx-sec"><h2>লেসন (${bn(ls.length)})</h2><div class="cx-ls">${ls.length ? ls.map(lessonRow).join("") : empty("লেসন শীঘ্রই যোগ হবে।")}</div></section>
<section class="cx-sec"><h2>কোর্স এক নজরে</h2>${inside(ls)}</section>
<section class="cx-sec"><h2>ক্লাস রুটিন ও ক্যালেন্ডার</h2>${rpdf(C.routine_pdf_url)}<div id="cxCal" class="cx-calw"></div></section>
${examsHtml()}
${C.description ? `<section class="cx-sec"><h2>কোর্স সম্পর্কে</h2><p style="white-space:pre-wrap">${esc(C.description)}</p></section>` : ""}</div>
<aside class="card side cx-side"><div class="price">${priceHtml(C)}</div><p class="sub">${esc(C.duration || "")}</p>${sideBox()}<ul class="cx-inc"><li>🎬 ভিডিও ক্লাস</li><li>📄 PDF নোট</li><li>📝 পরীক্ষা ও ফলাফল</li><li>🗓️ ক্লাস রুটিন</li></ul></aside></div>`;
  drawCal();
  if ($("#rpT")) $("#rpT").onclick = () => { const v = $("#rpV"); v.hidden = !v.hidden; if (!v.hidden && !v.firstChild) v.innerHTML = `<iframe src="${esc(pdfSrc(C.routine_pdf_url))}" title="রুটিন PDF" loading="lazy"></iframe>`; $("#rpT").textContent = v.hidden ? "👁 দেখুন" : "✕ বন্ধ করুন"; };
  $$(".cx-b[data-l]").forEach((b) => b.onclick = () => { cur = b.dataset.l; mode = b.dataset.m; draw(); if (innerWidth < 900) $("#cxView").scrollIntoView({ behavior: "smooth", block: "start" }); });
  $$(".cx-l.lk").forEach((r) => r.onclick = () => toast("এই লেসন দেখতে কোর্সে ভর্তি হতে হবে", true));
  if ($("#done")) $("#done").onclick = async () => {
    const has = done.has(cur), t = sb.from("lesson_progress");
    const { error } = has ? await t.delete().eq("lesson_id", cur).eq("user_id", M.user.id) : await t.insert({ lesson_id: cur, user_id: M.user.id });
    if (error) return toast(error.message, true);
    has ? done.delete(cur) : done.add(cur); sig = ""; draw();
  };
  if ($("#go")) $("#go").onclick = async () => {
    $("#go").disabled = true;
    const r = await sb.rpc("enroll_course", { p_course: id, p_trx: $("#trx")?.value || null, p_phone: $("#ph")?.value || null });
    if (r.error) { $("#er").textContent = r.error.message; $("#go").disabled = false; return; }
    toast(r.data === "active" ? "ভর্তি সম্পন্ন!" : "আবেদন জমা হয়েছে। অ্যাডমিন অনুমোদন করলে কোর্স চালু হবে"); load();
  };
}
live(["lessons", "events", "enrollments", "exams", "courses"], () => load(true));
load();
