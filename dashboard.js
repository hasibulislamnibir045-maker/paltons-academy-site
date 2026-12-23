const TABS = [["home", "ওভারভিউ"], ["courses", "আমার কোর্স"], ["routine", "ক্লাস ও রুটিন"], ["qbank", "প্রশ্নব্যাংক"], ["exams", "পরীক্ষা"], ["results", "ফলাফল"], ["profile", "প্রোফাইল"]];
let M, enrolls = [], exams = [], results = [], events = [], links = {}, ov = {}, attempts = [], rpdfs = {};
const driveId = (u) => (/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/.exec(u || "") || [])[1];
const pdfSrc = (u) => driveId(u) ? `https://drive.google.com/file/d/${driveId(u)}/preview` : /\.pdf(?:[?#]|$)/i.test(u || "") ? `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(u)}` : "";
const pdfDown = (u) => driveId(u) ? `https://drive.google.com/uc?export=download&id=${driveId(u)}` : u;
const routinePdfs = () => enrolls.filter((e) => e.status === "active" && url(rpdfs[e.course_id])).map((e) => { const u = rpdfs[e.course_id]; return `<div class="rpdf"><div class="rp-h"><i>📄</i><span><b>রুটিন PDF</b><small>${esc(e.courses?.title || "")}</small></span><span class="row-btns">${pdfSrc(u) ? `<button type="button" class="btn sm" data-rp="${esc(e.course_id)}">👁 দেখুন</button>` : ""}<a class="btn o sm" target="_blank" rel="noopener" href="${esc(pdfDown(u))}">⬇ ডাউনলোড</a></span></div><div class="rp-v" id="rp_${esc(e.course_id)}" hidden></div></div>`; }).join("");

const examRow = (x) => {
  const soon = x.starts_at && new Date(x.starts_at) > new Date(), over = x.ends_at && new Date(x.ends_at) < new Date();
  return `<a class="item" href="exam.html?id=${x.id}"><span>📝 ${esc(x.title)}<small>${esc(x.course || "ফ্রি পরীক্ষা")} · ${x.kind === "written" ? "লিখিত পরীক্ষা" : bn(x.questions) + "টি প্রশ্ন · " + bn(x.duration_min) + " মিনিট"}${soon ? " · শুরু " + day(x.starts_at) : ""}</small></span><span class="chip ${over ? "bad" : soon ? "wait" : "ok"}">${over ? "শেষ" : soon ? "আসছে" : x.used ? "দিয়েছেন" : "চলছে"}</span></a>`;
};
const resultRow = (r) => `<a class="item" href="exam.html?result=${r.id}"><span>${esc(r.title)}<small>${day(r.at)}</small></span><span class="chip ${r.passed ? "ok" : "bad"}">${bn(r.score)}/${bn(r.total)}</span></a>`;
const wingKey = (c) => { const n = c.wings?.name || ""; return /^univ/i.test(n) ? "un" : /^nurs/i.test(n) ? "nu" : "jo"; };
const courseCard = (e) => {
  const c = e.courses || {}, o = ov[e.course_id] || {}, total = o.total || 0, done = o.done || 0, pct = total ? Math.min(100, Math.round(done / total * 100)) : 0, ok = e.status === "active";
  const soon = (o.exams || []).filter((x) => x.starts_at && new Date(x.starts_at) > new Date()).length;
  const body = ok ? `<div class="progress"><i style="width:${pct}%"></i></div><small>অগ্রগতি ${bn(pct)}% · মোট ক্লাস ${total ? bn(total) : "-"} · সম্পন্ন ${bn(done)} · আসন্ন পরীক্ষা ${bn(soon)}</small><div class="meta"><a class="btn o sm cta" href="course.html?id=${e.course_id}">পড়া চালিয়ে যান →</a></div>`
    : e.status === "pending" ? `<p class="lock">⏳ অ্যাডমিনের অনুমোদনের অপেক্ষায়। অনুমোদন হলে ক্লাস খুলবে।</p>` : `<p class="lock">এই কোর্সে এখন প্রবেশাধিকার নেই।</p>`;
  return `<div class="course ${ok ? "" : "locked"}"><div class="thumb w-${wingKey(c)}">${url(c.thumbnail_url) ? `<img src="${esc(c.thumbnail_url)}" alt="">` : esc((c.title || "?")[0])}<span class="chip ${STATUS[e.status]?.[1]}">${STATUS[e.status]?.[0]}</span></div><div class="cb"><span class="tag">${esc(c.wings?.name || "")}</span><h3>${esc(c.title)}</h3>${body}</div></div>`;
};
const mine = (list) => list.length ? `<div class="grid">${list.map(courseCard).join("")}</div>`
  : empty("এখনো কোনো কোর্সে যুক্ত হননি।", '<a class="btn" href="index.html#courses">কোর্স দেখুন</a>');
const pendingBox = () => { const p = enrolls.filter((e) => e.status === "pending"); return p.length ? `<h3 class="sh">⏳ অনুমোদনের অপেক্ষায়</h3><div class="grid">${p.map(courseCard).join("")}</div>` : ""; };

let calM = new Date(); calM.setDate(1); let calSel = "";
const miniCal = () => {
  const y = calM.getFullYear(), m = calM.getMonth(), first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate(), pad = (v) => String(v).padStart(2, "0");
  const KC = { class: "#16a34a", exam: "#dc2626", notice: "#7c3aed", holiday: "#64748b" }, KL = { class: "ক্লাস", exam: "পরীক্ষা", notice: "নোটিশ", holiday: "ছুটি" };
  const by = {}; events.filter((r) => r.status !== "cancelled").forEach((r) => (by[r.event_date] = by[r.event_date] || []).push(r)); const t = today();
  let cells = "".padStart(first, "x").split("").map(() => "<span></span>").join("");
  for (let d = 1; d <= n; d++) {
    const ds = `${y}-${pad(m + 1)}-${pad(d)}`, ev = by[ds] || [], kinds = [...new Set(ev.map((r) => r.kind))];
    const dots = ev.length ? `<u>${kinds.slice(0, 4).map((x) => `<b style="background:${KC[x] || "#2563eb"}"></b>`).join("")}</u>${ev.length > 1 ? `<em>${bn(ev.length)}</em>` : ""}` : "";
    cells += `<button type="button" class="d ${ev.length ? "has" : ""} ${ds === t ? "td" : ""} ${ds === calSel ? "sel" : ""}" data-d="${ds}">${bn(d)}${dots}</button>`;
  }
  const sel = calSel ? events.filter((r) => r.event_date === calSel) : [];
  return `<div class="mcal"><div class="mc-h"><button type="button" data-m="-1" aria-label="আগের মাস">‹</button><b>${calM.toLocaleDateString("bn-BD", { month: "long", year: "numeric" })}</b><button type="button" data-m="1" aria-label="পরের মাস">›</button></div><div class="mc-w">${["র", "সো", "ম", "বু", "বৃ", "শু", "শ"].map((x) => `<i>${x}</i>`).join("")}</div><div class="mc-g">${cells}</div><div class="mc-leg">${Object.keys(KC).map((x) => `<span><b style="background:${KC[x]}"></b>${KL[x]}</span>`).join("")}</div></div>${calSel ? `<h3 class="sh">${new Date(calSel + "T00:00:00").toLocaleDateString("bn-BD", { day: "numeric", month: "long" })}-এর ক্লাস</h3>${sel.length ? sel.map(evCard).join("") : empty("এই দিনে কিছু নেই।")}` : ""}`;
};

const today = () => new Date().toLocaleDateString("en-CA");
const evCard = (r) => {
  const l = links[r.id] || {}, past = r.event_date < today(), cancelled = r.status === "cancelled", cname = enrolls.find((e) => e.course_id === r.course_id)?.courses?.title;
  return `<div class="ev ${r.kind}"><i>${r.kind === "exam" ? "📝" : "🎬"}</i><span><b>${esc(r.title)}</b><small>${new Date(r.event_date + "T00:00:00").toLocaleDateString("bn-BD", { weekday: "short", day: "numeric", month: "short" })} ${esc(r.event_time || "")}${r.end_time ? " - " + esc(r.end_time) : ""}${r.subject ? " · " + esc(r.subject) : ""}${r.teacher ? " · " + esc(r.teacher) : ""}${cname ? " · " + esc(cname) : ""}</small>
${cancelled ? '<span class="chip bad">বাতিল</span>' : r.status === "changed" ? '<span class="chip wait">সময় পরিবর্তিত</span>' : ""}
${!cancelled && !past ? `<span class="row-btns">${l.class_link ? `<a class="btn o sm" target="_blank" rel="noopener" href="${esc(l.class_link)}">${r.kind === "exam" ? "পরীক্ষায় অংশ নিন" : "ক্লাসে যোগ দিন"}</a>` : ""}${l.group_link ? `<a class="btn g sm" target="_blank" rel="noopener" href="${esc(l.group_link)}">গ্রুপে যোগ দিন</a>` : ""}</span>` : ""}${url(r.pdf_url) ? `<a class="btn g sm" target="_blank" rel="noopener" href="${esc(r.pdf_url)}">📄 PDF</a>` : ""}</span></div>`;
};
const evGroup = (t, l) => l.length ? `<h3 style="margin:18px 0 8px">${t}</h3>${l.map(evCard).join("")}` : "";

function header() {
  const p = M.profile, name = p.full_name || M.user.email, active = enrolls.some((e) => e.status === "active");
  $("#who").innerHTML = `${url(p.avatar_url) ? `<img class="av" src="${esc(p.avatar_url)}" alt="">` : `<span class="av">${esc(name[0].toUpperCase())}</span>`}
<div style="flex:1;min-width:0"><h2>${esc(name)}</h2><small>${esc(M.user.email)}</small><div class="idrow"><span class="chip">ID: PA-${esc(M.user.id.replace(/-/g, "").slice(0, 6).toUpperCase())}</span><span class="chip ${active ? "ok" : "wait"}">${active ? "সক্রিয় শিক্ষার্থী" : "কোর্সে যুক্ত হননি"}</span></div></div><div class="acts"><a class="btn g sm" href="#profile">প্রোফাইল সম্পাদনা</a>${ADMIN.includes(p.role) ? '<a class="btn o sm" href="admin/dashboard.html">অ্যাডমিন</a>' : ""}<button class="btn g sm" id="out">লগআউট</button></div>`;
  $("#out").onclick = async () => { await sb.auth.signOut(); location.href = "login.html"; };
}

const PANES = {
  home() {
    const active = enrolls.filter((e) => e.status === "active"), avg = results.length ? Math.round(results.reduce((a, r) => a + Math.max(0, r.score) / r.total * 100, 0) / results.length) : 0;
    const prog = active.length ? Math.round(active.reduce((a, e) => a + (ov[e.course_id]?.total ? Math.min(100, (ov[e.course_id].done / ov[e.course_id].total) * 100) : 0), 0) / active.length) : 0;
    const td = events.filter((r) => r.event_date === today() && r.status !== "cancelled");
    const pend = enrolls.filter((e) => e.status === "pending").length;
    return `<div class="stats"><a class="stat" href="#courses">চালু কোর্স<b>${bn(active.length)}</b></a><a class="stat" href="#courses">অনুমোদনের অপেক্ষায়<b>${bn(pend)}</b></a><a class="stat" href="#exams">মোট পরীক্ষা<b>${bn(exams.length)}</b></a><a class="stat" href="#results">পরীক্ষা দিয়েছেন<b>${bn(results.length)}</b></a><a class="stat" href="#results">গড় নম্বর<b>${bn(avg)}%</b></a><a class="stat" href="#courses">প্রস্তুতির অগ্রগতি<b>${bn(prog)}%</b></a></div>
<h3>আজকের ক্লাস</h3>${td.length ? td.map(evCard).join("") : empty("আজ কোনো ক্লাস বা পরীক্ষা নেই।", '<a class="btn g sm" href="#routine">পুরো রুটিন দেখুন</a>')}
<h3 style="margin-top:22px">আমার কোর্স</h3>${mine(active)}${pendingBox()}${exams.length ? `<h3 style="margin-top:22px">সাম্প্রতিক পরীক্ষা</h3>${exams.slice(0, 4).map(examRow).join("")}` : ""}`;
  },
  routine() {
    const t = today(), live = events.filter((r) => r.status !== "cancelled" || r.event_date >= t);
    const up = live.filter((r) => r.event_date > t), td = events.filter((r) => r.event_date === t), pastL = events.filter((r) => r.event_date < t).reverse().slice(0, 15);
    if (!events.length) return routinePdfs() + empty(enrolls.some((e) => e.status === "active") ? "আপনার কোর্সের রুটিন এখনো দেওয়া হয়নি।" : "রুটিন দেখতে কোনো কোর্সে ভর্তি হোন।", '<a class="btn" href="index.html#courses">কোর্স দেখুন</a>');
    return `${routinePdfs()}<div id="mycal">${miniCal()}</div>${evGroup("আজকের ক্লাস", td)}${evGroup("আসন্ন ক্লাস ও পরীক্ষা", up.filter((r) => r.kind !== "exam"))}${evGroup("আসন্ন পরীক্ষা", up.filter((r) => r.kind === "exam"))}${evGroup("আগের ক্লাস", pastL)}`;
  },
  courses: () => mine(enrolls.filter((e) => e.status === "active")) + pendingBox() + (enrolls.some((e) => !["active", "pending"].includes(e.status)) ? `<h3 class="sh">অন্যান্য</h3>${mine(enrolls.filter((e) => !["active", "pending"].includes(e.status)))}` : ""),
  qbank() {
    const n = attempts.length, acc = n ? Math.round(attempts.reduce((a, r) => a + (r.total ? r.correct / r.total : 0), 0) / n * 100) : 0, best = attempts.reduce((m, r) => Math.max(m, r.total ? Math.round(r.correct / r.total * 100) : 0), 0);
    const row = (r) => {
      const p = r.qb_papers || {}, pct = r.total ? Math.round(r.correct / r.total * 100) : 0, col = pct >= 70 ? "#16a34a" : pct >= 40 ? "#f59e0b" : "#dc2626";
      return `<div class="qa-row"><span class="qa-t"><b>${esc(p.title || "প্রশ্নপত্র")}</b><small>${esc(p.qb_folders?.name || "")}${p.year ? " · " + bn(p.year).replace(/,/g, "") : ""} · ${day(r.created_at)}</small><span class="qa-bar"><i style="width:${pct}%;background:${col}"></i></span></span><span class="qa-s"><b style="color:${col}">${bn(pct)}%</b><small>✔ ${bn(r.correct)} · ✘ ${bn(r.wrong)} · ⏭ ${bn(r.skipped)}</small></span>${p.id ? `<span class="qa-a"><a class="btn o sm" href="qpaper.html?id=${r.paper_id}&mode=practice">আবার অনুশীলন</a><a class="btn g sm" href="qpaper.html?id=${r.paper_id}&mode=read">উত্তর দেখুন</a></span>` : ""}</div>`;
    };
    return `<div class="qb-hero"><span class="qb-i">🏛️</span><div><h3>প্রশ্নব্যাংক</h3><p>উইং → ফোল্ডার → বিগত বছরের পুরো প্রশ্নপত্র। উত্তরসহ পড়ুন, তারপর নিজে অনুশীলন করুন।</p></div><a class="btn" href="qbank.html">প্রশ্নব্যাংক খুলুন →</a></div>
<div class="stats"><div class="stat">মোট অনুশীলন<b>${bn(n)}</b></div><div class="stat">গড় সঠিক<b>${bn(acc)}%</b></div><div class="stat">সেরা ফল<b>${bn(best)}%</b></div></div>
<h3 class="sh">সাম্প্রতিক অনুশীলন</h3>${n ? attempts.map(row).join("") : empty("এখনো কোনো প্রশ্নপত্র অনুশীলন করেননি।", '<a class="btn" href="qbank.html">অনুশীলন শুরু করুন</a>')}`;
  },
  exams: () => exams.length ? exams.map(examRow).join("") : empty("আপনার জন্য এখন কোনো পরীক্ষা নেই।"),
  results: () => results.length ? results.map(resultRow).join("") : empty("এখনো কোনো পরীক্ষা দেননি।", '<a class="btn" href="#exams">পরীক্ষা দেখুন</a>'),
  profile() {
    const p = M.profile, f = (id, l, v, x = "") => `<div><label for="${id}">${l}</label><input id="${id}" value="${esc(v || "")}" ${x}></div>`;
    return `<form class="card" id="pf"><h3>আমার তথ্য</h3><div class="avup">${url(p.avatar_url) ? `<img class="av" src="${esc(p.avatar_url)}" alt="">` : `<span class="av">${esc((p.full_name || M.user.email)[0].toUpperCase())}</span>`}<div><label for="p_file">ছবি আপলোড (সর্বোচ্চ ৩MB)</label><input id="p_file" type="file" accept="image/*"></div></div><div class="fields">${f("p_name", "নাম *", p.full_name)}${f("p_phone", "মোবাইল নম্বর", p.phone, 'type="tel"')}${f("p_inst", "শিক্ষা প্রতিষ্ঠান", p.institution)}${f("p_guard", "অভিভাবকের মোবাইল", p.guardian_phone, 'type="tel"')}${f("p_addr", "ঠিকানা", p.address)}${f("p_av", "ছবির লিংক (https://...)", p.avatar_url, 'type="url"')}</div><button class="btn" style="margin-top:14px">সেভ করুন</button></form>
<form class="card qcard" id="wf"><h3>পাসওয়ার্ড বদলান</h3><div class="fields">${f("w1", "নতুন পাসওয়ার্ড", "", 'type="password" autocomplete="new-password"')}${f("w2", "আবার লিখুন", "", 'type="password" autocomplete="new-password"')}</div><button class="btn g" style="margin-top:14px">পাসওয়ার্ড আপডেট</button></form>`;
  },
};

function rpClick(e) {
  const b = e.target.closest("[data-rp]"); if (!b) return;
  const v = $("#rp_" + b.dataset.rp); if (!v) return;
  v.hidden = !v.hidden; b.textContent = v.hidden ? "👁 দেখুন" : "✕ বন্ধ করুন";
  if (!v.hidden && !v.firstChild) v.innerHTML = `<iframe src="${esc(pdfSrc(rpdfs[b.dataset.rp]))}" title="রুটিন PDF" loading="lazy"></iframe>`;
}
function calClick(e) {
  const b = e.target.closest("[data-m],[data-d]"); if (!b || !$("#mycal")) return;
  if (b.dataset.m) calM.setMonth(calM.getMonth() + +b.dataset.m); else calSel = calSel === b.dataset.d ? "" : b.dataset.d;
  $("#mycal").innerHTML = miniCal();
}
function draw() {
  const k = PANES[location.hash.slice(1)] ? location.hash.slice(1) : "home";
  $("#tabs").innerHTML = TABS.map(([t, l]) => `<a class="pill ${t === k ? "on" : ""}" href="#${t}">${l}</a>`).join("");
  $("#pane").innerHTML = PANES[k]();
  if (k !== "profile") return;
  $("#pf").onsubmit = async (e) => {
    e.preventDefault();
    const v = (i) => $("#" + i).value.trim();
    const { error } = await sb.rpc("update_my_profile", { p_name: v("p_name"), p_phone: v("p_phone"), p_address: v("p_addr"), p_institution: v("p_inst"), p_guardian: v("p_guard"), p_avatar: v("p_av") });
    if (error) return toast(error.message, true);
    M = await me(); header(); toast("প্রোফাইল সেভ হয়েছে");
  };
  $("#p_file").onchange = async (e) => {
    let file = e.target.files[0]; if (!file) return;
    if (!/^image\//.test(file.type) || file.size > 8 * 1048576) return toast("৮MB-এর ছোট একটি ছবি দিন", true);
    file = await paShrink(file, 400, 0.85);
    const path = `avatars/${M.user.id}/${Date.now()}.${(file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    toast("আপলোড হচ্ছে...");
    const up = await sb.storage.from("files").upload(path, file, { cacheControl: PA_CACHE });
    if (up.error) return toast("ছবি আপলোড হয়নি: " + up.error.message, true);
    const link = sb.storage.from("files").getPublicUrl(path).data.publicUrl, p = M.profile;
    const { error } = await sb.rpc("update_my_profile", { p_name: p.full_name || "", p_phone: p.phone || "", p_address: p.address || "", p_institution: p.institution || "", p_guardian: p.guardian_phone || "", p_avatar: link });
    if (error) return toast(error.message, true);
    M = await me(); header(); draw(); toast("প্রোফাইল ছবি বদলেছে");
    const a = $("#authLink"); if (a) a.innerHTML = `<img src="${esc(link)}" alt="">`;
  };
  $("#wf").onsubmit = async (e) => {
    e.preventDefault();
    const a = $("#w1").value;
    if (a.length < 6 || a !== $("#w2").value) return toast("দুই ঘরে একই, কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন", true);
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) return toast(error.message, true);
    e.target.reset(); toast("পাসওয়ার্ড বদলেছে");
  };
}

(async () => {
  M = await me();
  if (!M) return toLogin();
  const [e, x, r, o] = await Promise.all([
    sb.from("enrollments").select("status,course_id,courses(title,duration,thumbnail_url,wings(name))").eq("user_id", M.user.id).order("created_at", { ascending: false }),
    sb.rpc("list_exams"), sb.rpc("my_results"), sb.rpc("public_overview")]);
  enrolls = e.data || []; exams = x.data || []; results = r.data || []; ov = o.data || {};
  const ids = enrolls.filter((z) => z.status === "active").map((z) => z.course_id);
  const evs = await sb.from("events").select("*").eq("is_published", true).order("event_date");
  events = (evs.data || []).filter((z) => ids.includes(z.course_id));
  try {
    const rp = await sb.from("courses").select("id,routine_pdf_url").in("id", ids);
    rpdfs = Object.fromEntries((rp.data || []).filter((z) => z.routine_pdf_url).map((z) => [z.id, z.routine_pdf_url]));
  } catch (e) { rpdfs = {}; }
  try {
    let at = await sb.from("qb_attempts").select("*,qb_papers(id,title,year,qb_folders(name,wing))").eq("user_id", M.user.id).order("created_at", { ascending: false }).limit(30);
    if (at.error) at = await sb.from("qb_attempts").select("*,qb_papers(id,title,year)").eq("user_id", M.user.id).order("created_at", { ascending: false }).limit(30);
    attempts = at.error ? [] : at.data || [];
  } catch (e) { attempts = []; }
  links = Object.fromEntries(((await sb.from("event_links").select("*").in("event_id", events.map((z) => z.id))).data || []).map((l) => [l.event_id, l]));
  if (e.error || x.error || r.error) toast("কিছু তথ্য লোড হয়নি: " + (e.error || x.error || r.error).message, true);
  header();
  draw(); addEventListener("hashchange", draw); addEventListener("click", calClick); addEventListener("click", rpClick);
})();
