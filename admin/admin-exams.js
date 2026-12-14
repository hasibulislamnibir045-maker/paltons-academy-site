// পরীক্ষা: তৈরি, প্রশ্ন পেস্ট, প্রকাশ, ফলাফল
let exMode = "all";
let examPre = null; // কোর্স কনটেন্ট পেজ থেকে "+ যোগ" চাপলে কোর্স আগে থেকে বসানো ফর্ম খোলে
const openNewExam = (type, course_id) => { examPre = { type, course_id }; const h = type === "written" ? "writtenexams" : type === "model" ? "modeltests" : "mcqexams"; if (location.hash === "#" + h) V[h](); else location.hash = h; };
const EXM = { all: ["পরীক্ষা", () => true], mcq: ["MCQ পরীক্ষা", (x) => x.kind !== "written" && x.category !== "model"], model: ["মডেল টেস্ট", (x) => x.kind !== "written" && x.category === "model"], written: ["লিখিত পরীক্ষা", (x) => x.kind === "written"] };
V.mcqexams = () => { exMode = "mcq"; return V.exams(); };
V.modeltests = () => { exMode = "model"; return V.exams(); };
V.writtenexams = () => { exMode = "written"; return V.exams(); };
V.exams = async () => {
  if (location.hash === "#exams") exMode = "all";
  const t = turn;
  const [exams0, courses, qs] = await Promise.all([q(sb.from("exams").select("*").order("created_at", { ascending: false })), courseList(), q(sb.from("questions").select("exam_id").limit(20000))]);
  if (t !== turn) return;
  if (examPre) { const p = examPre; examPre = null; return p.type === "written" ? writtenForm(null, courses, { course_id: p.course_id }) : examForm(null, courses, { course_id: p.course_id }); }
  const cm = Object.fromEntries(courses.map((c) => [c.id, c.title])), exams = exams0.filter(EXM[exMode][1]);
  const mcqBtn = exMode === "model" ? "+ নতুন মডেল টেস্ট" : "+ MCQ পরীক্ষা";
  pane().innerHTML = `<div class="head"><h1>${EXM[exMode][0]}</h1><div class="row-btns">${exMode !== "written" ? `<button class="btn o" id="new">${mcqBtn}</button>` : ""}${exMode === "all" || exMode === "written" ? '<button class="btn" id="neww">+ লিখিত পরীক্ষা</button>' : ""}</div></div><div id="list">${exams.length ? exams.map((x) => `<div class="item"><span><b>${esc(x.title)}</b><small>${esc(x.course_id ? cm[x.course_id] || "" : "সবার জন্য ফ্রি")} · ${x.kind === "written" ? "লিখিত" : bn(qs.filter((r) => r.exam_id === x.id).length) + "টি প্রশ্ন · " + bn(x.duration_min) + " মিনিট"}</small></span><div class="acts"><button class="btn g sm" data-a="pub" data-id="${x.id}">${x.is_published ? "✓ প্রকাশিত" : "খসড়া"}</button><button class="btn g sm" data-a="edit" data-id="${x.id}">এডিট</button><button class="btn g sm" data-a="res" data-id="${x.id}">ফলাফল</button><button class="btn d sm" data-a="del" data-id="${x.id}">মুছুন</button></div></div>`).join("") : empty("এখনো কোনো পরীক্ষা নেই।")}</div>`;
  if ($("#new")) $("#new").onclick = () => examForm(null, courses);
  if ($("#neww")) $("#neww").onclick = () => writtenForm(null, courses);
  $("#list").onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const x = exams.find((r) => r.id === b.dataset.id), a = b.dataset.a;
    if (a === "edit") return (x.kind === "written" ? writtenForm : examForm)(x, courses);
    if (a === "res") return (x.kind === "written" ? writtenResults : examResults)(x);
    if (a === "del") { if (!confirm(`"${x.title}" ও এর সব ফলাফল মুছে যাবে। নিশ্চিত?`)) return; await q(sb.from("exams").delete().eq("id", x.id)); }
    else {
      if (x.kind !== "written" && !x.is_published && !qs.some((r) => r.exam_id === x.id)) return toast("আগে প্রশ্ন যোগ করুন", true);
      await q(sb.from("exams").update({ is_published: !x.is_published }).eq("id", x.id));
    }
    V.exams();
  };
};

const local = (d) => d ? new Date(new Date(d) - new Date(d).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "";

async function examForm(x, courses, pre) {
  const t = ++turn;
  const old = x ? await q(sb.from("questions").select("*").eq("exam_id", x.id).order("sort_order")) : [];
  if (t !== turn) return;
  const v = x || { duration_min: 20, negative_mark: 0.25, pass_percent: 40, max_attempts: 0, is_published: true, ...pre };
  const F = [["title", "পরীক্ষার নাম *"], ["course_id", "কোন কোর্সের জন্য", "select", [["", "সবার জন্য ফ্রি (লগইন লাগবে)"], ...courses.map((c) => [c.id, c.title])]], ["duration_min", "সময় (মিনিট)", "number"], ["negative_mark", "ভুল উত্তরে কাটা (০ থেকে ১)", "number"], ["pass_percent", "পাস নম্বর (%)", "number"], ["max_attempts", "কতবার দিতে পারবে (০ = যতবার ইচ্ছা)", "number"], ["starts_at", "শুরুর সময় (ঐচ্ছিক)", "datetime-local"], ["ends_at", "শেষ সময় (ঐচ্ছিক)", "datetime-local"], ["is_published", "প্রকাশ করুন", "check"]];
  const vals = { ...v, starts_at: local(v.starts_at), ends_at: local(v.ends_at) };
  const text = MCQ.serialize(old.map((o) => ({ q: o.question, o: o.options, a: o.answer, e: o.explanation })));
  pane().innerHTML = `<div class="head"><h1>${x ? "পরীক্ষা এডিট" : "নতুন পরীক্ষা"}</h1><button class="btn g" id="back">← তালিকা</button></div>
<div class="card"><div class="fields">${F.map((f) => field(f, vals[f[0]])).join("")}</div></div>
<div class="card qcard"><h3>প্রশ্ন পেস্ট করুন</h3><p class="sub">সব প্রশ্ন একসাথে পেস্ট করুন (বাংলা বা ইংরেজি)। উত্তর লাইনে "উত্তর: খ" লিখুন, অথবা সঠিক অপশনের পাশে ✓ দিন। Excel/Sheet থেকে কপি করলে কলাম: প্রশ্ন, অপশন ৪টি, উত্তর, ব্যাখ্যা।</p>
<textarea id="raw" rows="16" placeholder="১. বাংলাদেশের রাজধানী কোনটি?&#10;ক) ঢাকা&#10;খ) খুলনা&#10;গ) রাজশাহী&#10;ঘ) সিলেট&#10;উত্তর: ক&#10;ব্যাখ্যা: ঢাকা বাংলাদেশের রাজধানী।">${esc(text)}</textarea></div>
<div id="preview"></div><div class="row-btns" style="margin-top:16px"><button class="btn o" id="save">পরীক্ষা সেভ করুন</button></div>`;
  let list = [], dirty = false;
  const preview = () => {
    list = MCQ.parse($("#raw").value);
    const bad = list.filter((p) => p.error).length;
    $("#preview").innerHTML = list.length ? `<p style="margin-top:14px"><span class="chip ok">ঠিক আছে ${bn(list.length - bad)}টি</span> ${bad ? `<span class="chip bad">সমস্যা ${bn(bad)}টি</span>` : ""}</p>` + list.map((p, i) => `<div class="card qcard"><h3>${bn(i + 1)}. ${esc(p.q)}</h3>${p.o.map((o, k) => `<div class="opt ${k === p.a ? "ok" : ""}"><i>${LETTER[k] || k + 1}</i>${esc(o)}</div>`).join("")}${p.e ? `<p class="note">${esc(p.e)}</p>` : ""}${p.error ? `<p class="msg">⚠ ${p.error}</p>` : ""}</div>`).join("") : "";
  };
  let wait;
  $("#raw").oninput = () => { dirty = true; clearTimeout(wait); wait = setTimeout(preview, 300); };
  $("#back").onclick = () => { if (!dirty || confirm("সেভ না করে ফিরে যাবেন?")) V.exams(); };
  $("#save").onclick = async () => {
    preview();
    const o = readFields(F);
    if (!o.title) return toast("পরীক্ষার নাম দিন", true);
    const bad = list.findIndex((p) => p.error);
    if (bad >= 0) return toast(`${bn(bad + 1)} নম্বর প্রশ্নে সমস্যা: ${list[bad].error}`, true);
    if (o.is_published && !list.length) return toast("প্রকাশ করতে অন্তত একটি প্রশ্ন দিন", true);
    for (const k of ["starts_at", "ends_at"]) o[k] = o[k] && new Date(o[k]).toISOString();
    if (o.starts_at && o.ends_at && o.ends_at <= o.starts_at) return toast("শেষ সময় শুরুর পরে হতে হবে", true);
    Object.assign(o, { duration_min: Math.round(o.duration_min || 20), negative_mark: o.negative_mark || 0, pass_percent: Math.round(o.pass_percent ?? 40), max_attempts: Math.round(o.max_attempts || 0) });
    $("#save").disabled = true;
    const { data: newId, error } = await sb.rpc("save_exam", { p_id: x?.id || null, p_exam: o, p_questions: list.map(({ q: text, o: opts, a, e }) => ({ q: text, o: opts, a, e: e || null })) });
    if (!error) { const cat = exMode === "model" ? "model" : exMode === "mcq" ? "mcq" : x?.category || "mcq"; try { await sb.from("exams").update({ category: cat }).eq("id", x?.id || newId); } catch (e) { /* update-11.sql চালানো না থাকলে বাদ */ } }
    if (error) { $("#save").disabled = false; return toast(error.message, true); }
    toast("পরীক্ষা সেভ হয়েছে"); V.exams();
  };
  preview();
}

async function examResults(x) {
  const t = ++turn;
  const rows = await q(sb.from("attempts").select("id,score,total,correct,wrong,submitted_at,profiles(full_name,email,phone)").eq("exam_id", x.id).not("submitted_at", "is", null).order("score", { ascending: false }).limit(2000));
  if (t !== turn) return;
  pane().innerHTML = `<div class="head"><h1>${esc(x.title)}: ফলাফল</h1><div class="row-btns"><button class="btn g" id="back">← তালিকা</button><button class="btn" id="csv" ${rows.length ? "" : "disabled"}>CSV ডাউনলোড</button></div></div>
${rows.length ? `<div class="card tw"><table><tr><th>#</th><th>নাম</th><th>নম্বর</th><th>সঠিক</th><th>ভুল</th><th>জমার সময়</th></tr>${rows.map((r, i) => `<tr><td>${bn(i + 1)}</td><td>${esc(r.profiles?.full_name || r.profiles?.email || "-")}</td><td>${bn(r.score)}/${bn(r.total)}</td><td>${bn(r.correct)}</td><td>${bn(r.wrong)}</td><td>${day(r.submitted_at)}</td></tr>`).join("")}</table></div>` : empty("এখনো কেউ পরীক্ষা জমা দেয়নি।")}`;
  $("#back").onclick = () => V.exams();
  $("#csv").onclick = () => {
    const cell = (v) => '"' + String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    const csv = [["name", "email", "phone", "score", "total", "correct", "wrong", "submitted"], ...rows.map((r) => [r.profiles?.full_name, r.profiles?.email, r.profiles?.phone, r.score, r.total, r.correct, r.wrong, r.submitted_at])].map((r) => r.map(cell).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); a.download = "result.csv"; a.click(); URL.revokeObjectURL(a.href);
  };
}

function writtenForm(x, courses, pre) {
  ++turn;
  const F = [["title", "পরীক্ষার নাম *"], ["course_id", "কোন কোর্সের জন্য", "select", [["", "সবার জন্য ফ্রি (লগইন লাগবে)"], ...courses.map((c) => [c.id, c.title])]], ["full_marks", "পূর্ণমান", "number"], ["starts_at", "শুরুর সময় (ঐচ্ছিক)", "datetime-local"], ["ends_at", "জমার শেষ সময় (ঐচ্ছিক)", "datetime-local"], ["paper_url", "প্রশ্নপত্রের PDF / ছবি", "file"], ["paper_text", "প্রশ্ন লিখে দিন", "area"], ["is_published", "প্রকাশ করুন", "check"]];
  const v = x ? { ...x, starts_at: local(x.starts_at), ends_at: local(x.ends_at) } : { is_published: true, ...pre };
  pane().innerHTML = `<div class="head"><h1>${x ? "লিখিত পরীক্ষা এডিট" : "নতুন লিখিত পরীক্ষা"}</h1><button class="btn g" id="back">← তালিকা</button></div><form class="card" id="wform"><div class="fields">${F.map((f) => field(f, v[f[0]])).join("")}</div><button class="btn o" style="margin-top:14px">সেভ করুন</button></form>`;
  $("#back").onclick = () => V.exams();
  $("#wform").onsubmit = async (e) => {
    e.preventDefault();
    const o = readFields(F);
    if (!o.title) return toast("পরীক্ষার নাম দিন", true);
    if (!o.paper_text && !o.paper_url) return toast("প্রশ্ন লিখুন অথবা ফাইল দিন", true);
    for (const k of ["starts_at", "ends_at"]) o[k] = o[k] && new Date(o[k]).toISOString();
    o.kind = "written";
    await q(x ? sb.from("exams").update(o).eq("id", x.id) : sb.from("exams").insert(o));
    toast("সেভ হয়েছে"); V.exams();
  };
}

async function writtenResults(x) {
  const t = ++turn;
  const rows = await q(sb.from("written_submissions").select("*,profiles(full_name,email)").eq("exam_id", x.id).order("submitted_at"));
  if (t !== turn) return;
  pane().innerHTML = `<div class="head"><h1>${esc(x.title)}: খাতা (${bn(rows.length)})</h1><button class="btn g" id="back">← তালিকা</button></div>
${rows.length ? rows.map((r) => `<form class="card qcard" data-id="${r.id}"><b>${esc(r.profiles?.full_name || r.profiles?.email || "-")}</b> <small>${day(r.submitted_at)}</small><p style="white-space:pre-wrap">${esc(r.answer_text || "")}</p>${url(r.answer_url) ? `<p><a class="btn g sm" target="_blank" rel="noopener" href="${esc(r.answer_url)}">খাতা খুলুন</a></p>` : ""}
<div class="fields"><div><label>নম্বর${x.full_marks ? " (পূর্ণমান " + bn(x.full_marks) + ")" : ""}</label><input name="marks" type="number" step="any" min="0" ${x.full_marks ? `max="${x.full_marks}"` : ""} value="${r.marks ?? ""}" required></div><div><label>মন্তব্য</label><input name="feedback" value="${esc(r.feedback || "")}"></div></div><button class="btn sm" style="margin-top:10px">নম্বর সেভ</button></form>`).join("") : empty("এখনো কেউ উত্তর জমা দেয়নি।")}`;
  $("#back").onclick = () => V.exams();
  $$("form[data-id]").forEach((f) => f.onsubmit = async (e) => {
    e.preventDefault();
    await q(sb.from("written_submissions").update({ marks: Number(f.elements.marks.value), feedback: f.elements.feedback.value.trim() || null }).eq("id", f.dataset.id));
    toast("নম্বর সেভ হয়েছে");
  });
}
