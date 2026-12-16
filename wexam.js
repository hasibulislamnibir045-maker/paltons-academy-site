// লিখিত পরীক্ষা: শুরু → টাইমার ও প্রশ্ন → খাতার ছবি/PDF আপলোড → জমা → নম্বর
const app = $("#app"), BUCKET = "written-answers", ID = param("id");
let W, U, answers = {}, files = [], tab = "all", offset = 0, tick, saveT, srvT, dirty = false, busy = false, sent = false, warned = false, KEY;
const fail = (t, extra = "") => { app.innerHTML = `<div class="wrap sec">${empty(esc(t), extra + '<a class="btn g" href="dashboard.html#exams">পরীক্ষার তালিকা</a>')}</div>`; };
const nowS = () => Date.now() + offset;
const fmt = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? bn(h) + ":" : "") + String(m).padStart(2, "0").replace(/\d/g, (d) => bn(d)) + ":" + String(s % 60).padStart(2, "0").replace(/\d/g, (d) => bn(d)); };
const Q = () => (W.questions?.length ? W.questions : [{ subject: "", text: W.paper_text || "", marks: W.full_marks, general: true }]).map((q, i) => ({ ...q, i }));
const subjects = () => [...new Set(Q().map((q) => q.subject || "সাধারণ"))];
const answered = (q) => (answers[q.i] || "").trim().length > 0;

async function boot() {
  if (!ID) return fail("পরীক্ষা খুঁজে পাওয়া যায়নি।");
  const s = await me();
  if (!s) return toLogin();
  U = s;
  KEY = `wx:${U.user.id}:${ID}`;
  await load();
}
async function load() {
  const { data, error } = await sb.rpc("get_written", { p_exam: ID });
  if (error || !data) return fail(error?.message || "পরীক্ষাটি পাওয়া যায়নি।", '<a class="btn o" href="dashboard.html#exams">আমার কোর্স দেখুন</a> ');
  W = data; offset = new Date(W.server_now).getTime() - Date.now();
  const m = W.mine;
  if (m?.status === "checked") return result();
  if (m?.status === "draft") {
    if (W.deadline && nowS() > new Date(W.deadline).getTime() + 80000) return submitted(true);
    return startExam(m);
  }
  if (m?.status === "submitted") return submitted();
  intro();
}
const badge = () => `<div class="badge"><i>🎓</i><div><b>${esc(W.student_name || U.profile.full_name || U.user.email || "পরীক্ষার্থী")}</b><small>${esc(W.batch_name || W.title)}</small></div>${W.mine?.roll ? `<span class="roll">রোল ${bn(W.mine.roll)}</span>` : ""}</div>`;

function intro() {
  const qs = Q(), start = W.open === false;
  app.innerHTML = `<main class="wx"><a class="tag" href="dashboard.html#exams">← সব পরীক্ষা</a>
<div class="hero"><small>✍️ লিখিত ব্যাচ</small><h1>${esc(W.title)}</h1><p>${esc(W.batch_name || "")}</p></div>${badge()}
<div class="facts"><div class="fact"><small>পূর্ণমান</small><b>${bn(W.full_marks || 0)}</b></div><div class="fact"><small>সময়</small><b>${bn(W.duration_min)} মিনিট</b></div><div class="fact"><small>প্রশ্ন</small><b>${W.questions?.length ? bn(qs.length) + "টি" : "প্রশ্নপত্র"}</b></div>${W.ends_at ? `<div class="fact"><small>শেষ সময়</small><b>${day(W.ends_at)}</b></div>` : ""}</div>
<div class="rules"><b>নিয়ম</b><ul><li>“পরীক্ষা শুরু করুন” চাপলেই টাইমার চালু হবে, থামানো যাবে না।</li><li>প্রশ্ন দেখে নিজের খাতায় (কাগজে) উত্তর লিখুন, তারপর খাতার ছবি বা PDF আপলোড করুন।</li><li>ইচ্ছা হলে নিচের বক্সেও টাইপ করে উত্তর দিতে পারেন।</li><li>সময় শেষ হলে যা আপলোড আছে তা নিজে থেকেই জমা হবে।</li></ul></div>
${url(W.paper_url) ? `<a class="btn g" target="_blank" rel="noopener" href="${esc(W.paper_url)}">📄 প্রশ্নপত্র PDF</a>` : ""}
${start ? '<p class="note">এই পরীক্ষার সময় শেষ।</p>' : '<div class="wxbar"><button class="btn o" id="go">▶ পরীক্ষা শুরু করুন</button></div>'}</main>`;
  if ($("#go")) $("#go").onclick = async (e) => {
    e.target.disabled = true;
    const { data, error } = await sb.rpc("start_written", { p_exam: ID });
    if (error) { e.target.disabled = false; return toast(error.message, true); }
    W = data; offset = new Date(W.server_now).getTime() - Date.now(); startExam(W.mine);
  };
}

async function startExam(m) {
  answers = { ...(m?.answers || {}) }; files = (m?.files || []).map((f) => ({ ...f, status: "done" }));
  try { const L = JSON.parse(localStorage.getItem(KEY) || "null"); if (L) { for (const [k, v] of Object.entries(L.answers || {})) if ((v || "").trim() && !(answers[k] || "").trim()) answers[k] = v; } } catch {}
  sent = false; warned = false; dirty = false;
  render();
  clearInterval(tick); clearInterval(saveT); clearInterval(srvT);
  tick = setInterval(timer, 500); saveT = setInterval(localSave, 5000); srvT = setInterval(serverSave, 30000);
  timer(); signThumbs();
}
function localSave() { try { localStorage.setItem(KEY, JSON.stringify({ answers, t: Date.now() })); const s = $("#svmsg"); if (s) s.textContent = "✓ অটো-সেভ " + new Date().toLocaleTimeString("bn-BD", { hour: "numeric", minute: "2-digit", second: "2-digit" }); } catch {} }
const filesMeta = () => files.filter((f) => f.status === "done").map(({ path, name, type }) => ({ path, name, type }));
async function serverSave() { if (!dirty || sent) return; dirty = false; await sb.rpc("save_written_draft", { p_exam: ID, p_answers: answers, p_files: filesMeta() }); }

function timer() {
  const dl = W.deadline ? new Date(W.deadline).getTime() : null, el = $("#tm"); if (!dl || !el) return;
  const left = dl - nowS();
  el.textContent = fmt(left);
  const bar = $(".wxtimer");
  if (left <= 300000) { bar.classList.add("warn"); if (!warned && left > 0) { warned = true; toast("⚠️ আর ৫ মিনিট বাকি! খাতা আপলোড শুরু করুন", true); } }
  if (left <= 0 && !sent) { sent = true; finish(true); }
}

function render() {
  const qs = Q(), subs = subjects(), shown = tab === "all" ? qs : qs.filter((q) => (q.subject || "সাধারণ") === tab);
  const cnt = (list) => `${bn(list.filter(answered).length)}/${bn(list.length)}`;
  const qcard = (q) => `<div class="wxq ${answered(q) ? "done" : ""}"><div class="qh"><span class="no">${q.general ? "✍" : bn(q.no || q.i + 1)}</span><div class="qt">${esc(q.text)}${q.image ? `<img class="qi" src="${esc(q.image)}" alt="">` : ""}</div>${q.marks ? `<span class="mk">${bn(q.marks)} নম্বর</span>` : ""}</div>
<textarea data-q="${q.i}" placeholder="চাইলে এখানে টাইপ করে উত্তর লিখুন (ঐচ্ছিক)">${esc(answers[q.i] || "")}</textarea></div>`;
  app.innerHTML = `<div class="wxtimer"><div><small>${esc(W.title)}</small><span class="sv" id="svmsg">অটো-সেভ চালু</span></div><b id="tm">--:--</b></div>
<main class="wx" style="padding-top:8px">${badge()}${url(W.paper_url) ? `<a class="btn g sm" target="_blank" rel="noopener" href="${esc(W.paper_url)}">📄 প্রশ্নপত্র PDF</a>` : ""}
${subs.length > 1 ? `<div class="wxtabs"><button data-t="all" class="${tab === "all" ? "on" : ""}">সব<span>${cnt(qs)}</span></button>${subs.map((s) => `<button data-t="${esc(s)}" class="${tab === s ? "on" : ""}">${esc(s)}<span>${cnt(qs.filter((q) => (q.subject || "সাধারণ") === s))}</span></button>`).join("")}</div>` : ""}
<div id="qs">${shown.map(qcard).join("")}</div>
<div class="wxup"><h3>📷 খাতার ছবি / PDF জমা দিন</h3><small>ক্যামেরা বা গ্যালারি থেকে এক বা একাধিক পাতার ছবি দিন (ছবি নিজে থেকেই ছোট হবে)। PDF হলে সর্বোচ্চ ১০ MB।</small>
<div class="pick"><label class="btn o sm">📸 ক্যামেরা<input type="file" accept="image/*" capture="environment" id="cam" hidden></label><label class="btn g sm">🖼️ গ্যালারি / PDF<input type="file" accept="image/*,application/pdf" multiple id="gal" hidden></label></div>
<div class="wxth" id="th"></div></div></main>
<div class="wxbar"><span class="sv" id="svmsg2"></span><button class="btn o" id="sub">✅ খাতা জমা দিন</button></div>`;
  paintThumbs();
  $$("[data-t]").forEach((b) => b.onclick = () => { tab = b.dataset.t; render(); timer(); });
  $$("textarea[data-q]").forEach((t) => t.oninput = () => { answers[t.dataset.q] = t.value; dirty = true; t.closest(".wxq").classList.toggle("done", !!t.value.trim()); });
  $$("textarea[data-q]").forEach((t) => t.onblur = () => { localSave(); $$(".wxtabs button").forEach((b) => { const l = b.dataset.t === "all" ? Q() : Q().filter((q) => (q.subject || "সাধারণ") === b.dataset.t); b.querySelector("span").textContent = `${bn(l.filter(answered).length)}/${bn(l.length)}`; }); });
  const add = (e) => { addFiles([...e.target.files]); e.target.value = ""; };
  $("#cam").onchange = add; $("#gal").onchange = add;
  $("#sub").onclick = confirmSubmit;
}

async function signThumbs() {
  for (const f of files) if (!f.src && f.type?.startsWith("image") && f.path) {
    const { data } = await sb.storage.from(BUCKET).createSignedUrl(f.path, 3600); if (data?.signedUrl) f.src = data.signedUrl;
  }
  paintThumbs();
}
function paintThumbs() {
  const th = $("#th"); if (!th) return;
  th.innerHTML = files.map((f, i) => `<div class="t ${f.status === "error" ? "err" : ""}" data-i="${i}"><span class="n">${bn(i + 1)}</span>${f.src ? `<img src="${esc(f.src)}" alt="">` : `<span class="pg">${f.type === "application/pdf" ? "📄" : "🖼️"}</span>`}
${f.status === "up" ? `<span class="st">আপলোড হচ্ছে…</span><span class="bar" style="width:60%"></span>` : f.status === "error" ? `<span class="st">ব্যর্থ</span>` : ""}
<span class="ac">${f.status === "error" ? '<button data-a="retry" title="আবার">↻</button>' : ""}<button data-a="l" title="আগে">◀</button><button data-a="r" title="পরে">▶</button><button data-a="x" title="বাদ">✕</button></span></div>`).join("") || '<p class="sub" style="grid-column:1/-1">এখনো কোনো ছবি যোগ হয়নি।</p>';
  th.onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const i = +b.closest(".t").dataset.i, a = b.dataset.a;
    if (a === "x") { const [f] = files.splice(i, 1); if (f.path) sb.storage.from(BUCKET).remove([f.path]); }
    else if (a === "l" && i > 0) [files[i - 1], files[i]] = [files[i], files[i - 1]];
    else if (a === "r" && i < files.length - 1) [files[i + 1], files[i]] = [files[i], files[i + 1]];
    else if (a === "retry") upload(files[i]);
    dirty = true; paintThumbs();
  };
}
function compress(file) {
  return new Promise((res) => {
    if (!file.type.startsWith("image/")) return res(file);
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => { URL.revokeObjectURL(u); res(b && b.size < file.size ? new File([b], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file); }, "image/jpeg", 0.8);
    };
    img.onerror = () => res(file); img.src = u;
  });
}
function addFiles(list) {
  for (const file of list) {
    if (!(file.type.startsWith("image/") || file.type === "application/pdf")) { toast("শুধু ছবি বা PDF দিন", true); continue; }
    if (file.size > 25 * 1024 * 1024 || (file.type === "application/pdf" && file.size > 10 * 1024 * 1024)) { toast(file.name + ": ফাইল বেশি বড়", true); continue; }
    const f = { name: file.name, type: file.type, raw: file, status: "up", src: file.type.startsWith("image/") ? URL.createObjectURL(file) : "" };
    files.push(f); upload(f);
  }
  paintThumbs();
}
async function upload(f) {
  f.status = "up"; paintThumbs();
  try {
    const body = await compress(f.raw), ext = body.type === "application/pdf" ? "pdf" : "jpg";
    const path = `${U.user.id}/${ID}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await sb.storage.from(BUCKET).upload(path, body, { contentType: body.type, upsert: false });
    if (error) throw error;
    f.path = path; f.type = body.type; f.status = "done"; delete f.raw; dirty = true; serverSave();
  } catch (e) { f.status = "error"; toast("আপলোড হয়নি, ↻ চাপুন (নেট দেখুন)", true); }
  paintThumbs();
}

function confirmSubmit() {
  const qs = Q(), n = qs.filter(answered).length, up = files.filter((f) => f.status === "up").length;
  if (up) return toast("ছবি আপলোড শেষ হওয়া পর্যন্ত অপেক্ষা করুন", true);
  if (!files.length && !n) return toast("খাতার ছবি দিন অথবা কিছু লিখুন", true);
  const d = document.createElement("div"); d.className = "wxfs";
  d.innerHTML = `<div><h3>জমা দেবেন?</h3><p>খাতার ছবি/PDF: <b>${bn(files.length)}টি</b>${W.questions?.length ? ` · টাইপ করা উত্তর: <b>${bn(n)}/${bn(qs.length)}</b>` : ""}</p><p class="sub">জমার পর স্যার খাতা দেখে নম্বর দিলে এখানেই দেখতে পাবেন।</p><div style="display:flex;gap:10px;margin-top:12px"><button class="btn g" id="no">আরও দেখি</button><button class="btn o" id="yes">হ্যাঁ, জমা দিন</button></div></div>`;
  document.body.append(d);
  $("#no").onclick = () => d.remove();
  $("#yes").onclick = () => { d.remove(); sent = true; finish(false); };
}
async function finish(auto) {
  if (busy) return; busy = true;
  for (let i = 0; i < 20 && files.some((f) => f.status === "up"); i++) await new Promise((r) => setTimeout(r, 500));
  if (auto) toast("সময় শেষ, খাতা জমা হচ্ছে…", true);
  const { data, error } = await sb.rpc("submit_written2", { p_exam: ID, p_answers: answers, p_files: filesMeta(), p_auto: !!auto });
  busy = false;
  if (error) { sent = false; return toast(error.message, true); }
  clearInterval(tick); clearInterval(saveT); clearInterval(srvT);
  try { localStorage.removeItem(KEY); } catch {}
  W = data; submitted();
}

function submitted(late) {
  clearInterval(tick); clearInterval(saveT); clearInterval(srvT);
  const m = W.mine || {}, canEdit = W.open && W.deadline && nowS() < new Date(W.deadline).getTime() && !late;
  app.innerHTML = `<main class="wx"><a class="tag" href="dashboard.html#exams">← সব পরীক্ষা</a><div class="card wxres"><div style="font-size:58px">✅</div><h1>${m.status === "draft" ? "সময় শেষ" : "খাতা জমা হয়েছে"}</h1>
<p class="sub">${esc(W.title)}${m.at ? " · " + day(m.at) : ""}${m.auto ? " · সময় শেষে নিজে থেকে জমা" : ""}</p>${badge()}
<p>খাতা: <b>${bn((m.files || []).length)}টি ছবি/PDF</b></p><p class="note">স্যার খাতা দেখছেন। নম্বর দিলে এই পেজেই ফলাফল চলে আসবে — রিফ্রেশ করে দেখুন।</p>
<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">${canEdit ? '<button class="btn g" id="ed">খাতা বদলান</button>' : ""}<button class="btn o" id="rf">🔄 ফলাফল দেখুন</button></div></div></main>`;
  $("#rf").onclick = load;
  if ($("#ed")) $("#ed").onclick = () => startExam(W.mine);
  if (late && m.status === "draft") sb.rpc("submit_written2", { p_exam: ID, p_answers: m.answers || {}, p_files: m.files || [], p_auto: true }).then(({ data }) => { if (data) { W = data; submitted(); } });
}

async function result() {
  const m = W.mine, { data: R } = await sb.rpc("written_result", { p_exam: ID }), full = Number(W.full_marks) || 0, pct = full ? Math.round(m.marks / full * 100) : 0;
  const qs = Q(), qm = m.question_marks || {};
  const sign = async (p) => (await sb.storage.from(BUCKET).createSignedUrl(p, 3600)).data?.signedUrl;
  const links = await Promise.all((m.files || []).map(async (f) => ({ ...f, u: await sign(f.path) })));
  app.innerHTML = `<main class="wx"><a class="tag" href="dashboard.html#exams">← সব পরীক্ষা</a>
<div class="card wxres"><h1>${esc(W.title)}</h1>${badge()}<div class="wxring" style="--p:${pct}"><div><b>${bn(m.marks)}</b><small>${full ? "/ " + bn(full) : ""}</small></div></div>
${R ? `<p>আপনার অবস্থান: <b>${bn(R.rank)}</b> / ${bn(R.total)} জন</p>` : ""}${m.feedback ? `<p class="note" style="text-align:left">💬 ${esc(m.feedback)}</p>` : ""}</div>
${Object.keys(qm).length ? `<div class="card"><h3>প্রশ্নভিত্তিক নম্বর</h3><div class="wxqm">${qs.filter((q) => qm[q.i] != null).map((q) => `<div><small>${esc(q.subject || "প্রশ্ন")} ${bn(q.no || q.i + 1)}</small><br><b>${bn(qm[q.i])}</b>${q.marks ? " / " + bn(q.marks) : ""}</div>`).join("")}</div></div>` : ""}
${W.answer_key_text || W.answer_key_url ? `<div class="card"><h3>✔ উত্তরপত্র</h3>${W.answer_key_text ? `<p style="white-space:pre-wrap">${esc(W.answer_key_text)}</p>` : ""}${url(W.answer_key_url) ? `<a class="btn g sm" target="_blank" rel="noopener" href="${esc(W.answer_key_url)}">উত্তরপত্র PDF</a>` : ""}</div>` : ""}
${links.length ? `<div class="card"><h3>আপনার জমা দেওয়া খাতা</h3><div class="wxth">${links.map((f, i) => `<a class="t" target="_blank" rel="noopener" href="${esc(f.u || "#")}">${f.type?.startsWith("image") && f.u ? `<img src="${esc(f.u)}" alt="">` : '<span class="pg">📄</span>'}<span class="n">${bn(i + 1)}</span></a>`).join("")}</div></div>` : ""}
${R?.top?.length ? `<div class="card wxtop"><h3>🏆 মেধাতালিকা (সেরা ১০)</h3><ul>${R.top.map((t, i) => `<li class="${t.me ? "me" : ""}"><span>${bn(i + 1)}. ${esc(t.name)}</span><b>${bn(t.marks)}</b></li>`).join("")}</ul></div>` : ""}</main>`;
}
boot();
