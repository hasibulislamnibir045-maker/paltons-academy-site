const GROUPS = [
  ["", [["home", "📊", "ড্যাশবোর্ড"]]],
  ["একাডেমি", [["courses", "📚", "কোর্স"], ["coursecontent", "🗃️", "কোর্স কনটেন্ট"], ["lessons", "🎬", "ক্লাস / লেসন"], ["events", "📅", "রুটিন ও ক্যালেন্ডার"], ["mcqexams", "✅", "MCQ পরীক্ষা"], ["modeltests", "🧪", "মডেল টেস্ট"], ["writtenexams", "✍️", "লিখিত পরীক্ষা"], ["exams", "📝", "সব পরীক্ষা"]]],
  ["প্রশ্নব্যাংক", [["qbuni", "🏛️", "প্রশ্নব্যাংক ফোল্ডার"], ["pdfsubs", "💳", "PDF সাবস্ক্রিপশন"], ["qbank", "📂", "PDF নোট ও আর্কাইভ"]]],
  ["শিক্ষার্থী", [["students", "🎓", "শিক্ষার্থী"], ["payments", "💳", "ভর্তি ও পেমেন্ট"], ["admissions", "📥", "আবেদন"], ["teachers", "👨‍🏫", "শিক্ষক"]]],
  ["কনটেন্ট ও প্রচার", [["banners", "🪧", "বিজ্ঞাপন ব্যানার"], ["testimonials", "💬", "রিভিউ"], ["success", "🏆", "শিক্ষার্থী সাফল্য"], ["notices", "📢", "নোটিশ"]]],
  ["বইঘর", [["books", "📖", "বই"], ["bookcats", "🗂", "বইয়ের ক্যাটাগরি"], ["orders", "🛒", "বইয়ের অর্ডার"], ["bookcoupons", "🎟", "কুপন"], ["bookreviews", "⭐", "রিভিউ ও নোটিফাই"], ["booksettings", "🚚", "ডেলিভারি ও পেমেন্ট"]]],
  ["সেটিংস", [["settings", "⚙️", "সেটিংস"]]],
];
const MENU = GROUPS.flatMap(([, l]) => l.map(([k, ic, t]) => [k, ic + " " + t]));
let globalQ = "";
const V = {}; // প্রতিটি পেজ
let M, turn = 0;
const pane = () => $("#pane");
const must = (r) => { if (r.error) { toast(r.error.message, true); throw r.error; } return r.data; };
const q = async (p) => must(await p);

// ফর্মের ঘর: [কী, লেবেল, ধরন, অপশন]
function field([k, l, type, opts], val) {
  const id = "f_" + k, v = val ?? "";
  if (type === "check") return `<div class="full"><label class="ck"><input type="checkbox" id="${id}" ${val ? "checked" : ""}> ${l}</label></div>`;
  const input = type === "area" ? `<textarea id="${id}">${esc(v)}</textarea>`
    : type === "select" ? `<select id="${id}">${opts.map(([o, t]) => `<option value="${o}" ${String(o) === String(v) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`
    : type === "file" ? `<input id="${id}" type="url" placeholder="লিংক দিন অথবা ফাইল আপলোড করুন" value="${esc(v)}"><input type="file" data-up="${id}" accept="image/*,application/pdf" aria-label="${l} আপলোড">`
    : `<input id="${id}" type="${type || "text"}" ${type === "number" ? 'step="any" min="0"' : ""} value="${esc(v)}">`;
  return `<div class="${type === "area" ? "full" : ""}"><label for="${id}">${l}</label>${input}</div>`;
}
function readFields(fields) {
  return Object.fromEntries(fields.map(([k, , type]) => {
    const el = $("#f_" + k);
    if (type === "check") return [k, el.checked];
    const v = el.value.trim();
    return [k, v === "" ? null : type === "number" ? Number(v) : v];
  }));
}

document.addEventListener("change", async (e) => {
  const input = e.target.closest("[data-up]"); let file = input?.files[0];
  if (!file) return;
  if (file.size > 10 * 1024 * 1024) return toast("১০ MB-এর ছোট ফাইল দিন", true);
  toast("আপলোড হচ্ছে...");
  file = await paShrink(file);
  const name = crypto.randomUUID() + "." + (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const { error } = await sb.storage.from("files").upload(name, file, { cacheControl: PA_CACHE });
  if (error) return toast("আপলোড হয়নি: " + error.message + " (setup.sql চালানো আছে?)", true);
  $("#" + input.dataset.up).value = sb.storage.from("files").getPublicUrl(name).data.publicUrl;
  toast("আপলোড হয়েছে। এবার সেভ বাটন চাপুন।");
});

// যোগ, সম্পাদনা, লুকানো, মোছা: সব তালিকার জন্য একটাই কোড
async function crud({ table, title, fields, name, sub, flag, order = "created_at", asc = false, defaults = {}, filter, prepare, extra = "", view }) {
  const t = turn;
  let query = sb.from(table).select("*").order(order, { ascending: asc });
  if (filter) query = query.eq(...filter);
  const rows = await q(query);
  if (t !== turn) return;
  const on = (r) => flag === "status" ? r.status === "published" : r[flag];
  pane().innerHTML = `<h1>${title}</h1>${extra}<form class="card" id="form"></form><input id="find" placeholder="খুঁজুন..." style="margin-top:14px"><div id="list"></div>`;
  function form(row) {
    const v = row ? (view ? view(row) : row) : defaults;
    $("#form").innerHTML = `<h3>${row ? "সম্পাদনা" : "নতুন যোগ করুন"}</h3><div class="fields">${fields.map((f) => field(f, v[f[0]])).join("")}</div><div class="row-btns" style="margin-top:14px"><button class="btn">${row ? "আপডেট করুন" : "যোগ করুন"}</button>${row ? '<button type="button" class="btn g" id="cancel">বাতিল</button>' : ""}</div>`;
    if (row) $("#cancel").onclick = () => form();
    $("#form").onsubmit = async (e) => {
      e.preventDefault();
      let o = readFields(fields);
      if (!o[name]) return toast("প্রথম প্রয়োজনীয় ঘরটি পূরণ করুন", true);
      if (prepare) o = await prepare(o, row);
      await q(row ? sb.from(table).update(o).eq("id", row.id) : sb.from(table).insert(o));
      toast(saveMsg || "সেভ হয়েছে"); saveMsg = ""; V[location.hash.slice(1)]();
    };
  }
  const draw = () => {
    const s = $("#find").value.toLowerCase(), list = rows.filter((r) => String(r[name]).toLowerCase().includes(s));
    $("#list").innerHTML = list.length ? list.map((r) => `<div class="item"><span><b>${esc(r[name])}</b><small>${sub ? esc(sub(r)) : ""}</small></span><div class="acts">${flag ? `<button class="btn g sm" data-a="flag" data-id="${r.id}">${on(r) ? "✓ চালু" : "লুকানো"}</button>` : ""}<button class="btn g sm" data-a="edit" data-id="${r.id}">এডিট</button><button class="btn d sm" data-a="del" data-id="${r.id}">মুছুন</button></div></div>`).join("") : empty("কিছু পাওয়া যায়নি।");
  };
  $("#find").oninput = draw;
  $("#list").onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const r = rows.find((x) => x.id === b.dataset.id);
    if (b.dataset.a === "edit") { form(r); $("#form").scrollIntoView(); return; }
    if (b.dataset.a === "del") { if (!confirm(`"${r[name]}" মুছে ফেলবেন?`)) return; await q(sb.from(table).delete().eq("id", r.id)); }
    else await q(sb.from(table).update(flag === "status" ? { status: on(r) ? "draft" : "published" } : { [flag]: !r[flag] }).eq("id", r.id));
    V[location.hash.slice(1)]();
  };
  form(); draw();
}

const courseList = () => q(sb.from("courses").select("id,title,wing_id").order("title"));
const picker = (id, list, val, first) => `<select id="${id}"><option value="">${first}</option>${list.map((c) => `<option value="${c.id}" ${c.id === val ? "selected" : ""}>${esc(c.title)}</option>`).join("")}</select>`;

// ---- একাধিক কোর্স বাছাই: একটি আপলোড → অনেক কোর্স ----
let saveMsg = "";
const coursePicker = (id, list, selected = []) => `<div class="cpk" id="${id}"><div class="cpk-h"><input class="cpk-s" type="search" placeholder="কোর্স খুঁজুন..."><button type="button" class="btn g sm" data-cpk="all">সব বাছুন</button><button type="button" class="btn g sm" data-cpk="none">মুছুন</button><span class="cpk-n">০টি বাছা</span></div><div class="cpk-g">${list.length ? list.map((c) => `<label class="cpk-i"><input type="checkbox" value="${c.id}" ${selected.includes(c.id) ? "checked" : ""}><span>${esc(c.title)}</span></label>`).join("") : '<small class="mute">অন্য কোনো কোর্স নেই।</small>'}</div></div>`;
const pickedCourses = (id) => [...document.querySelectorAll(`#${id} .cpk-g input:checked`)].map((x) => x.value);
const cpkCount = (box) => { const n = box.querySelectorAll(".cpk-g input:checked").length; box.querySelector(".cpk-n").textContent = bn(n) + "টি বাছা"; };
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-cpk]"); if (!b) return;
  const box = b.closest(".cpk");
  box.querySelectorAll(".cpk-i").forEach((l) => { if (!l.hidden) l.querySelector("input").checked = b.dataset.cpk === "all"; }); cpkCount(box);
});
document.addEventListener("change", (e) => { const box = e.target.closest?.(".cpk"); if (box && e.target.type === "checkbox") cpkCount(box); });
document.addEventListener("input", (e) => {
  if (!e.target.classList?.contains("cpk-s")) return;
  const v = e.target.value.trim().toLowerCase(); e.target.closest(".cpk").querySelectorAll(".cpk-i").forEach((l) => { l.hidden = !!v && !l.textContent.toLowerCase().includes(v); });
});
// একটি লেসন (ও ঐচ্ছিক ক্লাসের তারিখ) অনেক কোর্সে যোগ; ক্রম প্রতিটি কোর্সের শেষে
async function lessonToCourses(o, ids, ev) {
  const all = await courseList();
  for (const cid of ids) {
    const last = await q(sb.from("lessons").select("sort_order").eq("course_id", cid).order("sort_order", { ascending: false }).limit(1));
    const { id, created_at, ...base } = o;
    const n = await q(sb.from("lessons").insert({ ...base, course_id: cid, sort_order: (last[0]?.sort_order || 0) + 1 }).select("id").single());
    if (ev?.date) await q(sb.from("events").insert({ title: o.title, course_id: cid, wing_id: all.find((c) => c.id === cid)?.wing_id || null, event_date: ev.date, event_time: ev.time || null, kind: "class", lesson_id: n.id, status: "scheduled", is_published: true }));
  }
  return ids.length;
}

V.home = async () => {
  const t = turn, count = (tb, f) => { let x = sb.from(tb).select("*", { count: "exact", head: true }); if (f) x = x.eq(...f); return x.then((r) => r.count ?? 0); };
  const [st, at, pe, ad, courses, lessons, en, exams, events, check] = await Promise.all([count("profiles", ["role", "student"]), count("attempts"), count("enrollments", ["status", "pending"]), count("admissions", ["status", "pending"]),
    q(sb.from("courses").select("*,wings(name)").order("created_at", { ascending: false })), q(sb.from("lessons").select("course_id,notes_url,is_active")), q(sb.from("enrollments").select("course_id,status,amount")),
    sb.from("exams").select("course_id,is_published").then((r) => r.data || []), sb.from("events").select("course_id,title,event_date,event_time,status,is_published").order("event_date").then((r) => r.data || []), sb.rpc("public_overview")]);
  if (t !== turn) return;
  const today = new Date().toLocaleDateString("en-CA");
  const s = (l, v, h) => `<a class="stat" href="#${h}">${l}<b>${v}</b></a>`;
  const card = (c) => {
    const ls = lessons.filter((x) => x.course_id === c.id && x.is_active), total = c.total_classes || 0, pct = total ? Math.min(100, Math.round(ls.length / total * 100)) : 0;
    const next = events.find((x) => x.course_id === c.id && x.is_published && x.status !== "cancelled" && x.event_date >= today);
    const changed = events.filter((x) => x.course_id === c.id && x.status !== "scheduled" && x.event_date >= today).length;
    const live = c.status === "published";
    return `<article class="card acard"><div class="head"><span class="tag">${esc(c.wings?.name || "উইং নেই")}</span><span class="chip ${live ? "ok" : "bad"}">${live ? "ওয়েবে দেখা যাচ্ছে" : "খসড়া, কেউ দেখছে না"}</span></div><h3>${esc(c.title)}</h3>
<div class="mini4"><span><b>${bn(ls.length)}</b>ক্লাস হয়েছে</span><span><b>${total ? bn(Math.max(0, total - ls.length)) : "-"}</b>বাকি</span><span><b>${bn(ls.filter((x) => x.notes_url).length)}</b>নোট</span><span><b>${bn(en.filter((x) => x.course_id === c.id && x.status === "active").length)}</b>শিক্ষার্থী</span></div>
<div class="progress"><i style="width:${pct}%"></i></div><small>${total ? "অগ্রগতি " + bn(pct) + "%" : "মোট ক্লাস সংখ্যা দেওয়া হয়নি"} · পরীক্ষা ${bn(exams.filter((x) => x.course_id === c.id).length)}টি</small>
<p class="note">${next ? `📅 পরের রুটিন: <b>${esc(next.title)}</b> · ${esc(next.event_date)} ${esc(next.event_time || "")}` : "📅 সামনে কোনো রুটিন নেই"}${changed ? `<br>⚠ পরিবর্তন/বাতিল: ${bn(changed)}টি` : ""}</p>
<div class="row-btns">${live ? "" : `<button class="btn o sm" data-pub="${c.id}">ওয়েবে প্রকাশ করুন</button>`}<button class="btn sm" data-go="lessons" data-c="${c.id}">ক্লাস ও নোট</button><button class="btn g sm" data-go="events" data-c="${c.id}">রুটিন</button><a class="btn g sm" href="#exams">পরীক্ষা</a><a class="btn g sm" target="_blank" href="../course.html?id=${c.id}">পেজ দেখুন</a></div></article>`;
  };
  pane().innerHTML = `<h1>স্বাগতম, ${esc(M.profile.full_name || "অ্যাডমিন")}</h1>
${pe + ad ? `<a class="alertbar" href="#${pe ? "payments" : "admissions"}"><span>⏳</span><b>${pe ? bn(pe) + " জনের ভর্তি অনুমোদনের অপেক্ষায়" : ""}${pe && ad ? " · " : ""}${ad ? bn(ad) + "টি নতুন আবেদন" : ""}</b><em>দেখুন →</em></a>` : ""}
${check.error ? '<p class="note">⚠ <b>ডেটাবেস আপডেট বাকি।</b> রিপোর <b>setup.sql</b> ফাইলটি Supabase → SQL Editor-এ চালান। না চালালে রুটিন, কোর্সের হিসাব, লিখিত পরীক্ষা ও আপলোড কাজ করবে না।</p>' : ""}
<div class="stats">${s("শিক্ষার্থী", bn(st), "students")}${s("কোর্স", bn(courses.length), "courses")}${s("পরীক্ষা দেওয়া হয়েছে", bn(at), "exams")}${s("পেমেন্ট যাচাই বাকি", bn(pe), "payments")}${s("নতুন আবেদন", bn(ad), "admissions")}${s("মোট আয়", "৳" + bn(en.filter((x) => x.status === "active").reduce((a, r) => a + Number(r.amount || 0), 0)), "payments")}</div>
<div class="row-btns" style="margin-bottom:18px"><a class="btn o" href="#exams">+ পরীক্ষা</a><a class="btn" href="#courses">+ কোর্স</a><a class="btn g" href="#lessons">+ ক্লাস ও নোট</a><a class="btn g" href="#events">+ রুটিন</a><a class="btn g" href="#notices">+ নোটিশ</a></div>
<h3 style="margin-bottom:10px">সব কোর্স</h3><div class="grid agrid" id="acourses">${courses.length ? courses.map(card).join("") : empty("এখনো কোনো কোর্স নেই।", '<a class="btn" href="#courses">কোর্স যোগ করুন</a>')}</div>`;
  $("#acourses").onclick = async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.pub) { await q(sb.from("courses").update({ status: "published" }).eq("id", b.dataset.pub)); toast("প্রকাশ হয়েছে"); return V.home(); }
    if (b.dataset.go === "lessons") lessonCourse = b.dataset.c; else eventCourse = b.dataset.c;
    location.hash = b.dataset.go;
  };
};

V.courses = async () => {
  const wings = await q(sb.from("wings").select("id,name"));
  return crud({ table: "courses", title: "কোর্স", name: "title", flag: "status", sub: (r) => `${r.price ? "৳" + (r.discount_price ?? r.price) : "ফ্রি"} · ${r.duration || ""}`,
    defaults: { status: "published" },
    fields: [["title", "কোর্সের নাম *"], ["wing_id", "উইং (এই উইংয়ের হোম/উইং পেজে দেখাবে)", "select", [["", "বাছুন"], ...wings.map((w) => [w.id, (/^Job/.test(w.name) ? "💼 " : /^Univ/.test(w.name) ? "🎓 " : /^Nurs/.test(w.name) ? "🩺 " : "") + w.name])]], ["duration", "সময়কাল (যেমন ৬ মাস)"], ["total_classes", "মোট কয়টি ক্লাস হবে", "number"], ["price", "মূল্য (ফ্রি হলে ০)", "number"], ["discount_price", "ছাড়ের মূল্য", "number"], ["thumbnail_url", "থাম্বনেইল ছবির লিংক", "file"], ["routine_pdf_url", "📄 রুটিন PDF (লিংক বা আপলোড)", "file"], ["status", "অবস্থা", "select", [["published", "প্রকাশিত"], ["draft", "খসড়া"]]], ["short_description", "সংক্ষিপ্ত বিবরণ", "area"], ["description", "বিস্তারিত", "area"]],
    prepare: (o, row) => ({ ...o, price: o.price ?? 0, total_classes: Math.round(o.total_classes || 0), ...(row ? {} : { slug: "c-" + Date.now().toString(36) }) }) });
};

let lessonCourse = "";
V.lessons = async () => {
  const courses = await courseList();
  if (!courses.length) { pane().innerHTML = "<h1>ক্লাস / লেসন</h1>" + empty("আগে একটি কোর্স যোগ করুন।", '<a class="btn" href="#courses">কোর্স যোগ করুন</a>'); return; }
  if (!courses.some((c) => c.id === lessonCourse)) lessonCourse = courses[0].id;
  const myLessons = await q(sb.from("lessons").select("*").eq("course_id", lessonCourse).order("sort_order")), others = courses.filter((c) => c.id !== lessonCourse);
  await crud({ table: "lessons", title: "ক্লাস / লেসন", name: "title", flag: "is_active", order: "sort_order", asc: true, filter: ["course_id", lessonCourse],
    sub: (r) => `ক্রম ${r.sort_order}${r.is_preview ? " · ফ্রি প্রিভিউ" : ""}${r.video_url ? "" : " · ভিডিও নেই"}`,
    fields: [["title", "লেসনের নাম *"], ["video_url", "ভিডিও লিংক (YouTube Unlisted / Drive)", "url"], ["notes_url", "নোট / PDF লিংক", "file"], ["sort_order", "ক্রম", "number"], ["is_preview", "ফ্রি প্রিভিউ (ভর্তি ছাড়াই দেখা যাবে)", "check"]],
    defaults: {}, prepare: async (o, row) => { const more = row ? [] : pickedCourses("lm_more"); if (more.length) { await lessonToCourses(o, more); saveMsg = bn(more.length + 1) + "টি কোর্সে যোগ হয়েছে"; } return { ...o, course_id: lessonCourse, sort_order: o.sort_order ?? 0 }; },
    extra: `<label for="lc">কোর্স</label>${picker("lc", courses, lessonCourse, "কোর্স বাছুন")}
<details class="card cpk-d"><summary><b>➕ নতুন লেসন আরও যেসব কোর্সে একসাথে যোগ হবে</b></summary><p class="sub">নিচের ফর্মে নতুন লেসন সেভ করলে এই কোর্সের সাথে এখানে বাছা কোর্সগুলোতেও একই লেসন (ভিডিও, PDF, বিবরণ) যোগ হবে।</p>${coursePicker("lm_more", others)}</details>
<details class="card cpk-d"><summary><b>📋 এই কোর্সের লেসন অন্য কোর্সে কপি করুন</b></summary><div class="row-btns" style="margin:8px 0"><select id="lcp_l">${myLessons.map((l) => `<option value="${l.id}">${esc(l.title)}</option>`).join("") || '<option value="">লেসন নেই</option>'}</select></div>${coursePicker("lcp_to", others)}<div class="row-btns" style="margin-top:10px"><button type="button" class="btn o" id="lcp_go">কপি করুন</button></div></details>
<details class="card" style="margin:12px 0"><summary><b>একসাথে অনেক ক্লাস পেস্ট করুন</b></summary><p class="sub">প্রতি লাইনে একটি: নাম | ভিডিও লিংক | নোট লিংক</p><textarea id="bulk" rows="6"></textarea><button class="btn" id="bulkGo" style="margin-top:8px">সব যোগ করুন</button></details>` });
  if (!$("#lc")) return;
  $("#lcp_go").onclick = async () => {
    const l = myLessons.find((x) => x.id === $("#lcp_l").value), to = pickedCourses("lcp_to");
    if (!l) return toast("কপি করার লেসন নেই", true); if (!to.length) return toast("কোন কোর্সে কপি হবে তা বাছুন", true);
    const { id, created_at, course_id, ...base } = l; await lessonToCourses(base, to); toast(bn(to.length) + "টি কোর্সে কপি হয়েছে"); V.lessons();
  };
  $("#lc").onchange = (e) => { if (e.target.value) { lessonCourse = e.target.value; V.lessons(); } };
  $("#bulkGo").onclick = async () => {
    const lines = $("#bulk").value.split("\n").map((l) => l.split("|").map((s) => s.trim())).filter((l) => l[0]);
    if (!lines.length) return toast("কিছু পেস্ট করুন", true);
    const last = await q(sb.from("lessons").select("sort_order").eq("course_id", lessonCourse).order("sort_order", { ascending: false }).limit(1));
    const from = last[0]?.sort_order || 0;
    await q(sb.from("lessons").insert(lines.map((l, i) => ({ course_id: lessonCourse, title: l[0], video_url: l[1] || null, notes_url: l[2] || null, sort_order: from + i + 1 }))));
    toast(bn(lines.length) + "টি ক্লাস যোগ হয়েছে"); V.lessons();
  };
};

V.teachers = () => crud({ table: "teachers", title: "শিক্ষক", name: "name", flag: "is_active", order: "sort_order", asc: true, sub: (r) => r.qualification || "",
  fields: [["name", "নাম *"], ["qualification", "যোগ্যতা"], ["photo_url", "ছবির লিংক", "file"], ["sort_order", "ক্রম", "number"]], prepare: (o) => ({ ...o, sort_order: o.sort_order ?? 0 }) });
const WING_OPTS = [["university", "বিশ্ববিদ্যালয়"], ["job", "জব প্রস্তুতি"], ["nursing", "নার্সিং"]];
V.qbank = () => crud({ table: "question_banks", title: "প্রশ্নব্যাংক ও PDF নোট", name: "title", flag: "is_published", order: "sort_order", asc: true,
  sub: (r) => `${(WING_OPTS.find((w) => w[0] === r.wing) || [])[1] || r.wing} · ${r.category || "ক্যাটাগরি নেই"} · ${r.kind === "notes" ? "নোট" : "প্রশ্ন"}`,
  defaults: { wing: "university", kind: "question" },
  extra: `<p class="mute">গুগল ড্রাইভে ফাইল "Anyone with the link" করে লিংক পেস্ট করুন। ক্যাটাগরি যেমন: ক ইউনিট, খ ইউনিট, গুচ্ছ, BCS, NTRCA, BSc নার্সিং।</p>`,
  fields: [["title", "শিরোনাম *"], ["wing", "উইং", "select", WING_OPTS], ["category", "ক্যাটাগরি (যেমন: ক ইউনিট)"], ["kind", "ধরন", "select", [["question", "প্রশ্নব্যাংক"], ["notes", "PDF নোট"]]], ["drive_url", "গুগল ড্রাইভ লিংক *", "url"], ["thumbnail_url", "থাম্বনেইল", "file"], ["description", "বিবরণ", "area"], ["sort_order", "ক্রম", "number"]],
  prepare: (o) => { if (!/^https?:\/\//i.test(o.drive_url || "")) { toast("ড্রাইভ লিংক দিন (https:// দিয়ে শুরু)", true); throw new Error("url"); } return { ...o, sort_order: o.sort_order ?? 0 }; } });
V.testimonials = () => crud({ table: "testimonials", title: "রিভিউ", name: "student_name", flag: "is_published", sub: (r) => r.course_name || "",
  fields: [["student_name", "শিক্ষার্থীর নাম *"], ["course_name", "কোর্সের নাম"], ["photo_url", "ছবি (ভিডিও না থাকলে দেখাবে)", "file"], ["video_url", "YouTube ভিডিও লিংক", "url"], ["rating", "রেটিং (১-৫)", "select", [["5", "★★★★★ (৫)"], ["4", "★★★★ (৪)"], ["3", "★★★ (৩)"], ["2", "★★ (২)"], ["1", "★ (১)"]]], ["wing", "উইং", "select", [["", "সব উইং"], ["job", "জব প্রস্তুতি"], ["university", "বিশ্ববিদ্যালয়"], ["nursing", "নার্সিং"]]], ["text", "মতামত", "area"]],
  defaults: { rating: 5 }, prepare: (o) => ({ ...o, rating: Number(o.rating) || 5, wing: o.wing || null }) });
V.success = () => crud({ table: "student_success", title: "শিক্ষার্থী সাফল্য", name: "title", flag: "is_published",
  sub: (r) => [r.name, r.course_title].filter(Boolean).join(" · "),
  defaults: { wing: "" },
  fields: [["title", "শিরোনাম * (যেমন: এমবিবিএস ভর্তি হয়েছে)"], ["name", "শিক্ষার্থীর নাম"], ["course_title", "কোর্সের নাম"], ["wing", "উইং", "select", [["", "সব উইং"], ["university", "বিশ্ববিদ্যালয়"], ["job", "জব প্রস্তুতি"], ["nursing", "নার্সিং"]]], ["description", "বিবরণ", "area"], ["badge", "ব্যাজ (যেমন: মেধাক্রম ১২, GPA 5.00)"], ["photo_url", "শিক্ষার্থীর ছবি (কার্ডে বড় করে দেখাবে)", "file"], ["result_photo_url", "ফলাফল/সনদের ছবি (ঐচ্ছিক — update-16.sql লাগবে)", "file"], ["video_url", "ভিডিও লিংক (YouTube/Drive)", "url"]] });
V.notices = () => crud({ table: "notices", title: "নোটিশ", name: "title", flag: "is_published", sub: (r) => day(r.created_at), fields: [["title", "শিরোনাম *"], ["body", "বিস্তারিত", "area"]] });

let eventCourse = "";
V.events = async () => {
  const [wings, courses] = await Promise.all([q(sb.from("wings").select("id,name")), courseList()]);
  const cm = Object.fromEntries(courses.map((c) => [c.id, c.title]));
  await crud({ table: "events", title: "রুটিন ও ক্যালেন্ডার", name: "title", flag: "is_published", order: "event_date", filter: eventCourse ? ["course_id", eventCourse] : null,
    sub: (r) => `${r.event_date} ${r.event_time || ""} · ${cm[r.course_id] || "সবার জন্য"}${r.status === "changed" ? " · পরিবর্তিত" : r.status === "cancelled" ? " · বাতিল" : ""}`,
    defaults: { kind: "class", status: "scheduled", course_id: eventCourse },
    fields: [["title", "বিষয় *"], ["course_id", "কোর্স", "select", [["", "সবার জন্য"], ...courses.map((c) => [c.id, c.title])]], ["event_date", "তারিখ *", "date"], ["event_time", "সময় (যেমন সন্ধ্যা ৭টা)"], ["kind", "ধরন", "select", [["class", "ক্লাস"], ["exam", "পরীক্ষা"], ["notice", "নোটিশ"], ["holiday", "ছুটি"]]], ["status", "অবস্থা", "select", [["scheduled", "ঠিক আছে"], ["changed", "পরিবর্তিত"], ["cancelled", "বাতিল"]]], ["wing_id", "উইং", "select", [["", "দুই উইং"], ...wings.map((w) => [w.id, w.name])]]],
    prepare: (o, row) => { if (!o.event_date) { toast("তারিখ দিন", true); throw new Error("date"); } o.wing_id = o.wing_id || courses.find((c) => c.id === o.course_id)?.wing_id || null; return row ? o : { ...o, is_published: true }; },
    extra: `<label for="ec">কোন কোর্সের রুটিন দেখবেন</label>${picker("ec", courses, eventCourse, "সব")}` });
  if ($("#ec")) $("#ec").onchange = (e) => { eventCourse = e.target.value; V.events(); };
};

let payFilter = "pending";
V.payments = async () => {
  const t = turn;
  const [en, courses] = await Promise.all([q(sb.from("enrollments").select("*").order("created_at", { ascending: false }).limit(500)), courseList()]);
  const ids = [...new Set(en.map((x) => x.user_id))];
  const people = ids.length ? await q(sb.from("profiles").select("id,full_name,email").in("id", ids)) : [];
  if (t !== turn) return;
  const pm = Object.fromEntries(people.map((p) => [p.id, p])), cm = Object.fromEntries(courses.map((c) => [c.id, c.title]));
  const list = en.filter((x) => !payFilter || x.status === payFilter);
  pane().innerHTML = `<h1>ভর্তি ও পেমেন্ট</h1><p class="sub">শিক্ষার্থী ভর্তির আবেদন করলে এখানে "যাচাই বাকি" থাকে। আপনি <b>অনুমোদন (কোর্স চালু)</b> চাপলেই শুধু ওই কোর্সের ক্লাস খুলবে। ফ্রি কোর্সেও একই নিয়ম।</p><div class="chips">${[["pending", "যাচাই বাকি"], ["active", "চালু"], ["rejected", "বাতিল"], ["", "সব"]].map(([k, l]) => `<button class="pill ${k === payFilter ? "on" : ""}" data-f="${k}">${l}</button>`).join("")}</div>
<div id="list">${list.length ? list.map((x) => { const u = pm[x.user_id] || {}; return `<div class="item"><span><b>${esc(u.full_name || u.email || "-")}</b> · ${esc(cm[x.course_id] || "")}<small>${x.amount > 0 ? "৳" + bn(x.amount) : "ফ্রি"} · TrxID: ${esc(x.trx_id || "-")} · bKash: ${esc(x.pay_phone || "-")} · ${day(x.created_at)}</small></span><div class="acts">${chip(x.status)}${x.status !== "active" ? `<button class="btn sm" data-s="active" data-id="${x.id}">✔ অনুমোদন (কোর্স চালু)</button>` : ""}${x.status !== "rejected" ? `<button class="btn d sm" data-s="rejected" data-id="${x.id}">${x.status === "active" ? "অ্যাক্সেস বন্ধ" : "বাতিল"}</button>` : ""}</div></div>`; }).join("") : empty("এই তালিকায় কিছু নেই।")}</div>`;
  $(".chips").onclick = (e) => { const b = e.target.closest("[data-f]"); if (b) { payFilter = b.dataset.f; V.payments(); } };
  $("#list").onclick = async (e) => {
    const b = e.target.closest("[data-s]"); if (!b || (b.dataset.s === "rejected" && !confirm("নিশ্চিত?"))) return;
    await q(sb.from("enrollments").update({ status: b.dataset.s }).eq("id", b.dataset.id)); toast("আপডেট হয়েছে"); badges(); V.payments();
  };
};

V.admissions = async () => {
  const t = turn, list = await q(sb.from("admissions").select("*,courses(title)").order("created_at", { ascending: false }).limit(500));
  if (t !== turn) return;
  pane().innerHTML = `<h1>ভর্তি আবেদন</h1><p class="sub">আবেদনকারীর ইমেইলে অ্যাকাউন্ট থাকলে অনুমোদনের সাথে সাথে কোর্স চালু হবে।</p><div id="list">${list.length ? list.map((a) => `<div class="item"><span><b>${esc(a.full_name)}</b> · ${esc(a.phone)}<small>${esc(a.courses?.title || "কোর্স বাছেনি")} · ${esc(a.email || "ইমেইল নেই")}</small><small>${esc([a.father_name && "পিতা: " + a.father_name, a.mother_name && "মাতা: " + a.mother_name, a.qualification, a.address].filter(Boolean).join(" · "))}</small></span><div class="acts">${chip(a.status)}${a.status !== "approved" ? `<button class="btn sm" data-a="ok" data-id="${a.id}">অনুমোদন</button>` : ""}${a.status !== "rejected" ? `<button class="btn d sm" data-a="no" data-id="${a.id}">বাতিল</button>` : ""}</div></div>`).join("") : empty("কোনো আবেদন নেই।")}</div>`;
  $("#list").onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    if (b.dataset.a === "ok") { const r = await q(sb.rpc("approve_admission", { p_id: b.dataset.id })); toast(r === "enrolled" ? "অনুমোদিত, কোর্স চালু হয়েছে" : "অনুমোদিত। অ্যাকাউন্ট খোলার পর শিক্ষার্থী পেজ থেকে কোর্স দিন।"); }
    else await q(sb.from("admissions").update({ status: "rejected" }).eq("id", b.dataset.id));
    badges(); V.admissions();
  };
};

V.students = async () => {
  const t = turn;
  const [people, courses, en] = await Promise.all([q(sb.from("profiles").select("*").order("created_at", { ascending: false }).limit(1000)), courseList(), q(sb.from("enrollments").select("id,user_id,course_id,status").limit(5000))]);
  if (t !== turn) return;
  const cm = Object.fromEntries(courses.map((c) => [c.id, c.title]));
  pane().innerHTML = `<h1>শিক্ষার্থী (${bn(people.length)})</h1><input id="find" placeholder="নাম, ইমেইল বা মোবাইল দিয়ে খুঁজুন"><div id="list"></div>`;
  if (globalQ) { $("#find").value = globalQ; globalQ = ""; }
  let open = null;
  const draw = () => {
    const s = $("#find").value.toLowerCase();
    $("#list").innerHTML = people.filter((p) => `${p.full_name} ${p.email} ${p.phone}`.toLowerCase().includes(s)).slice(0, 100).map((p) => {
      const mine = en.filter((e) => e.user_id === p.id);
      return `<div class="item"><span><b>${esc(p.full_name || "-")}</b> ${ADMIN.includes(p.role) ? '<span class="chip wait">অ্যাডমিন</span>' : ""}<small>${esc(p.email || "")} · ${esc(p.phone || "মোবাইল নেই")} · কোর্স ${bn(mine.filter((e) => e.status === "active").length)}টি</small></span><button class="btn g sm" data-open="${p.id}">${open === p.id ? "বন্ধ" : "দেখুন"}</button></div>`
        + (open !== p.id ? "" : `<div class="card"><p>প্রতিষ্ঠান: ${esc(p.institution || "-")} · ঠিকানা: ${esc(p.address || "-")} · অভিভাবক: ${esc(p.guardian_phone || "-")}</p>
${mine.map((e) => `<div class="item"><span>${esc(cm[e.course_id] || "")}</span><div class="acts">${chip(e.status)}<button class="btn sm ${e.status === "active" ? "d" : ""}" data-en="${e.id}" data-to="${e.status === "active" ? "cancelled" : "active"}">${e.status === "active" ? "অ্যাক্সেস বন্ধ" : "চালু করুন"}</button></div></div>`).join("")}
<label for="add">কোর্সে যুক্ত করুন</label><div class="row-btns">${picker("add", courses, "", "কোর্স বাছুন")}<button class="btn" data-add="${p.id}">যুক্ত করুন</button>${ADMIN.includes(p.role) ? "" : `<button class="btn g" data-pw="${p.id}">🔑 পাসওয়ার্ড রিসেট</button>`}${p.id === M.user.id ? "" : `<button class="btn g" data-role="${p.id}">${ADMIN.includes(p.role) ? "অ্যাডমিন বাতিল" : "অ্যাডমিন বানান"}</button>`}</div></div>`);
    }).join("") || empty("কেউ পাওয়া যায়নি।");
  };
  $("#find").oninput = draw;
  $("#list").onclick = async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.open) { open = open === d.open ? null : d.open; return draw(); }
    if (d.pw) {
      const p = people.find((x) => x.id === d.pw);
      const rnd = "Pa" + Math.random().toString(36).slice(2, 8) + Math.floor(10 + Math.random() * 89);
      const v = prompt(`${p.full_name || p.email}-এর নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)।\nনিচে একটি সাজেশন দেওয়া আছে, চাইলে বদলান:`, rnd);
      if (v === null) return;
      if (v.trim().length < 6) return toast("কমপক্ষে ৬ অক্ষর দিন", true);
      await q(sb.rpc("admin_set_password", { target: p.id, new_password: v.trim() }));
      prompt("পাসওয়ার্ড বদলেছে। শিক্ষার্থীকে এটি জানিয়ে দিন (কপি করুন):", v.trim());
      return toast("পাসওয়ার্ড রিসেট হয়েছে");
    }
    if (d.en) { await q(sb.from("enrollments").update({ status: d.to }).eq("id", d.en)); en.find((x) => x.id === d.en).status = d.to; }
    else if (d.add) {
      const course_id = $("#add").value; if (!course_id) return toast("কোর্স বাছুন", true);
      const row = await q(sb.from("enrollments").upsert({ user_id: d.add, course_id, status: "active" }, { onConflict: "user_id,course_id" }).select("id,user_id,course_id,status").single());
      const i = en.findIndex((x) => x.id === row.id); i < 0 ? en.push(row) : en[i] = row;
    } else if (d.role) {
      const p = people.find((x) => x.id === d.role), role = ADMIN.includes(p.role) ? "student" : "admin";
      if (!confirm(`${p.full_name || p.email}-এর রোল "${role}" করবেন?`)) return;
      await q(sb.from("profiles").update({ role }).eq("id", p.id)); p.role = role;
    }
    toast("আপডেট হয়েছে"); draw();
  };
  draw();
};

V.settings = async () => {
  const S = await settings();
  const F = [["academy_name", "একাডেমির নাম"], ["phone", "ফোন"], ["whatsapp", "WhatsApp নম্বর (01...)"], ["contact_email", "ইমেইল", "email"], ["bkash_number", "bKash নম্বর (Send Money)"], ["book_delivery_charge", "বইয়ের ডেলিভারি চার্জ (টাকা, শুধু সংখ্যা)"], ["address", "ঠিকানা"], ["hero_title", "হোমপেজের বড় শিরোনাম"], ["hero_sub", "হোমপেজের ছোট লেখা", "area"], ["sir_name", "স্যারের নাম"], ["sir_title", "স্যারের পদবি / পরিচয়"], ["sir_photo_url", "স্যারের ছবির লিংক (https://...)", "file"], ["sir_message", "স্যারের বাণী (দিলে হোমপেজে দেখাবে)", "area"], ["facebook", "Facebook পেজ লিংক", "url"], ["youtube", "YouTube চ্যানেল লিংক", "url"]];
  pane().innerHTML = `<h1>সেটিংস</h1><form class="card" id="sf"><div class="fields">${F.map((f) => field(f, S[f[0]])).join("")}</div><button class="btn" style="margin-top:14px">সেভ করুন</button></form>
<form class="card qcard" id="wf"><h3>অ্যাডমিন পাসওয়ার্ড বদলান</h3><label for="w1">নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)</label><input id="w1" type="password" autocomplete="new-password"><button class="btn g" style="margin-top:12px">আপডেট</button></form>
<div class="card qcard"><h3>🖼️ পুরনো ছবি ছোট করুন (ডেটা খরচ কমাতে)</h3><p>আগে আপলোড করা বড় ছবি (কোর্স, ব্যানার, শিক্ষক, সাফল্য, রিভিউ, বই) নতুন করে ছোট করে বসায়। একবার চালালেই হবে; চলার সময় পেজ বন্ধ করবেন না।</p><button class="btn" id="shrinkAll">ছবি ছোট করা শুরু করুন</button><pre id="shrinkLog" style="white-space:pre-wrap;margin-top:10px;font-size:13px"></pre></div>`;
  $("#shrinkAll").onclick = async (e) => {
    e.target.disabled = true; const log = (t) => { $("#shrinkLog").textContent += t + "\n"; };
    const T = [["courses", "thumbnail_url"], ["site_banners", "image_url"], ["teachers", "photo_url"], ["testimonials", "photo_url"], ["student_success", "photo_url"], ["student_success", "result_photo_url"], ["books", "cover_url"], ["profiles", "avatar_url"]];
    const base = sb.storage.from("files").getPublicUrl("x").data.publicUrl.replace(/x$/, ""); let saved = 0, n = 0;
    for (const [tb, col] of T) {
      const { data, error } = await sb.from(tb).select("id," + col).not(col, "is", null).limit(2000);
      if (error) { log(`${tb}.${col}: বাদ (${error.message})`); continue; }
      for (const r of data) {
        const u = r[col]; if (!u || !u.startsWith(base)) continue;
        try {
          const blob = await (await fetch(u)).blob(); if (blob.size < 150 * 1024) continue;
          const f = await paShrink(new File([blob], "a." + (blob.type.split("/")[1] || "jpg"), { type: blob.type }), col === "avatar_url" ? 400 : 1280);
          if (f.size >= blob.size) continue;
          const name = crypto.randomUUID() + "." + f.name.split(".").pop();
          const up = await sb.storage.from("files").upload(name, f, { cacheControl: PA_CACHE }); if (up.error) throw up.error;
          await q(sb.from(tb).update({ [col]: sb.storage.from("files").getPublicUrl(name).data.publicUrl }).eq("id", r.id));
          saved += blob.size - f.size; n++; log(`${tb}: ${(blob.size / 1048576).toFixed(1)}MB → ${(f.size / 1048576).toFixed(2)}MB`);
        } catch (er) { log(`${tb} ${r.id}: ব্যর্থ (${er.message || er})`); }
      }
    }
    log(`শেষ। ${n}টি ছবি ছোট হয়েছে, মোট ${(saved / 1048576).toFixed(1)}MB কমেছে।`); e.target.disabled = false;
  };
  $("#sf").onsubmit = async (e) => {
    e.preventDefault();
    await q(sb.from("site_settings").upsert(Object.entries(readFields(F)).map(([key, value]) => ({ key, value: value ?? "", updated_at: new Date().toISOString() })), { onConflict: "key" }));
    toast("সেভ হয়েছে");
  };
  $("#wf").onsubmit = async (e) => {
    e.preventDefault();
    if ($("#w1").value.length < 8) return toast("কমপক্ষে ৮ অক্ষর দিন", true);
    await q(sb.auth.updateUser({ password: $("#w1").value })); e.target.reset(); toast("পাসওয়ার্ড বদলেছে");
  };
};

async function badges() {
  for (const [key, table] of [["payments", "enrollments"], ["admissions", "admissions"]]) {
    const { count } = await sb.from(table).select("*", { count: "exact", head: true }).eq("status", "pending");
    const a = $(`#side a[href="#${key}"]`);
    $("em", a)?.remove(); if (count) a.insertAdjacentHTML("beforeend", `<em>${bn(count)}</em>`);
  }
}

async function route() {
  const k = V[location.hash.slice(1)] ? location.hash.slice(1) : "home";
  if (location.hash !== "#" + k) history.replaceState(null, "", "#" + k);
  turn++;
  $$("#side a.m").forEach((a) => a.classList.toggle("on", a.hash === "#" + k));
  const tt = MENU.find((m) => m[0] === k); if ($("#ttl") && tt) $("#ttl").textContent = tt[1];
  $("#side").classList.remove("open");
  pane().innerHTML = "<p>লোড হচ্ছে...</p>";
  try { await V[k](); }
  catch (e) { pane().innerHTML = empty("লোড করা যায়নি: " + esc(e.message) + "<br>Supabase-এ update-3.sql চালানো হয়েছে কিনা দেখুন।"); }
}

async function start() {
  M = await me();
  if (!M) return location.replace("index.html");
  if (!ADMIN.includes(M.profile.role)) { $("#side").remove(); pane().innerHTML = empty(`${esc(M.user.email)} অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই।`, '<button class="btn" id="out">অন্য অ্যাকাউন্টে লগইন</button>'); $("#out").onclick = logout; return; }
  $("#side").innerHTML = `<a class="logo" href="#home"><i>প</i><span>পল্টন’স<small>অ্যাডমিন প্যানেল</small></span></a>${GROUPS.map(([g, l]) => `<div class="grp">${g ? `<h6>${g}</h6>` : ""}${l.map(([k, ic, t]) => `<a class="m" href="#${k}"><i>${ic}</i><span>${t}</span></a>`).join("")}</div>`).join("")}<div class="grp"><h6>লিংক</h6><a class="m" href="../index.html" target="_blank"><i>🌐</i><span>ওয়েবসাইট</span></a><a class="m" href="../books.html" target="_blank"><i>📖</i><span>বইঘর</span></a><a class="m" href="#" id="out"><i>🚪</i><span>লগআউট</span></a></div>`;
  const nm = esc(M.profile.full_name || M.user.email || "অ্যাডমিন");
  $("#tbar").innerHTML = `<button class="burger" id="burger2" aria-label="মেনু">☰</button><h2 id="ttl"></h2><form id="gs" role="search"><input id="gq" placeholder="শিক্ষার্থী খুঁজুন (নাম/ইমেইল/মোবাইল)" aria-label="খুঁজুন"></form><span class="me"><i>${nm.slice(0, 1)}</i><b>${nm}</b></span>`;
  $("#gs").onsubmit = (e) => { e.preventDefault(); globalQ = $("#gq").value.trim(); $("#gq").value = ""; if (location.hash === "#students") V.students(); else location.hash = "students"; };
  $("#burger2").onclick = (e) => { e.stopPropagation(); $("#side").classList.toggle("open"); };
  $("#out").onclick = (e) => { e.preventDefault(); logout(); };
  pane().onclick = () => $("#side").classList.remove("open");
  addEventListener("hashchange", route); route(); badges();
}
async function logout() { await sb.auth.signOut(); location.replace("index.html"); }
addEventListener("DOMContentLoaded", start);
