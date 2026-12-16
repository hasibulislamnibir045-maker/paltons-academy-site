const app = $("#app");
const fail = (t) => { app.innerHTML = `<div class="wrap sec">${empty(esc(t), '<a class="btn" href="dashboard.html#exams">পরীক্ষার তালিকা</a>')}</div>`; };

async function intro(id) {
  const { data, error } = await sb.rpc("list_exams");
  const x = (data || []).find((e) => e.id === id);
  if (error || !x) return fail(error?.message || "পরীক্ষাটি পাওয়া যায়নি, অথবা এই কোর্সে আপনি যুক্ত নন।");
  if (x.kind === "written") return location.replace("wexam.html?id=" + x.id);
  const board = (await sb.rpc("leaderboard", { p_exam: id })).data || [];
  app.innerHTML = `<main class="wrap sec" style="max-width:720px"><a class="tag" href="dashboard.html#exams">← সব পরীক্ষা</a><div class="card qcard"><h1>${esc(x.title)}</h1><p class="sub">${esc(x.course || "সবার জন্য ফ্রি")}</p>
<p>প্রশ্ন: <b>${bn(x.questions)}টি</b> · সময়: <b>${bn(x.duration_min)} মিনিট</b> · ভুল উত্তরে কাটা: <b>${bn(x.negative_mark)}</b>${x.max_attempts ? ` · সুযোগ: <b>${bn(x.used)}/${bn(x.max_attempts)}</b>` : ""}</p>
${x.starts_at ? `<p>শুরু: <b>${day(x.starts_at)}</b></p>` : ""}${x.ends_at ? `<p>শেষ: <b>${day(x.ends_at)}</b></p>` : ""}
<p class="note">শুরু করলে সময় চলতে থাকবে। সময় শেষ হলে উত্তর নিজে থেকেই জমা হবে।</p><button class="btn o w" id="start">পরীক্ষা শুরু করুন</button><p class="msg" id="msg"></p></div>
${board.length ? `<div class="card qcard"><h3>🏆 মেধা তালিকা (প্রথমবারের ফল)</h3><div class="tw"><table><tr><th>#</th><th>নাম</th><th>নম্বর</th><th>সময়</th></tr>${board.map((r, i) => `<tr class="${r.me ? "me" : ""}"><td>${bn(i + 1)}</td><td>${esc(r.name)}</td><td>${bn(r.score)}/${bn(r.total)}</td><td>${bn(Math.floor(r.seconds / 60))}মি ${bn(r.seconds % 60)}সে</td></tr>`).join("")}</table></div></div>` : ""}</main>`;
  $("#start").onclick = async () => {
    $("#start").disabled = true;
    const r = await sb.rpc("start_exam", { p_exam: id });
    if (r.error) { $("#msg").textContent = r.error.message; return; }
    if (r.data.finished) return location.replace("exam.html?result=" + r.data.finished);
    run(r.data);
  };
}

async function written(x) {
  const { data: W, error } = await sb.rpc("get_written", { p_exam: x.id });
  if (error) return fail(error.message);
  const m = W.mine, graded = m && m.marks != null;
  app.innerHTML = `<main class="wrap sec" style="max-width:760px"><a class="tag" href="dashboard.html#exams">← সব পরীক্ষা</a>
<div class="card qcard"><h1>${esc(W.title)}</h1><p class="sub">লিখিত পরীক্ষা${W.full_marks ? " · পূর্ণমান " + bn(W.full_marks) : ""}${W.ends_at ? " · জমার শেষ সময় " + day(W.ends_at) : ""}</p>
${W.paper_text ? `<p style="white-space:pre-wrap">${esc(W.paper_text)}</p>` : ""}${url(W.paper_url) ? `<p><a class="btn g" target="_blank" rel="noopener" href="${esc(W.paper_url)}">📄 প্রশ্নপত্র খুলুন</a></p>` : ""}</div>
${graded ? `<div class="card qcard"><h3>ফলাফল: ${bn(m.marks)}${W.full_marks ? "/" + bn(W.full_marks) : ""}</h3>${m.feedback ? `<p class="note">${esc(m.feedback)}</p>` : ""}<p style="white-space:pre-wrap">${esc(m.answer_text || "")}</p></div>`
    : W.open ? `<form class="card qcard" id="wf">${m ? '<p class="msg ok">আপনার উত্তর জমা আছে। খাতা দেখার আগ পর্যন্ত বদলাতে পারবেন।</p>' : ""}<label for="at">উত্তর লিখুন</label><textarea id="at" rows="10">${esc(m?.answer_text || "")}</textarea>
<label for="au">অথবা খাতার ছবি/PDF-এর Google Drive লিংক (Anyone with link)</label><input id="au" type="url" value="${esc(m?.answer_url || "")}"><button class="btn o w" style="margin-top:12px">উত্তর জমা দিন</button></form>`
    : `<p class="note">${m ? "আপনার উত্তর জমা আছে, খাতা দেখা হলে নম্বর এখানে আসবে।" : "জমা দেওয়ার সময় শেষ।"}</p>`}</main>`;
  if ($("#wf")) $("#wf").onsubmit = async (e) => {
    e.preventDefault();
    const r = await sb.rpc("submit_written", { p_exam: x.id, p_text: $("#at").value, p_url: $("#au").value });
    if (r.error) return toast(r.error.message, true);
    toast("উত্তর জমা হয়েছে"); written(x);
  };
}

function run(P) {
  const ans = { ...P.answers }, end = Date.now() + P.seconds_left * 1000, n = P.questions.length;
  let sending = false, timer, saveT;
  app.innerHTML = `<div class="examtop"><div class="wrap"><b>${esc(P.title)}</b><span class="timer" id="tm"></span></div></div>
<main class="wrap" style="max-width:760px;padding-bottom:40px"><div class="palette" id="pal">${P.questions.map((_, i) => `<a href="#q${i}" data-i="${i}">${bn(i + 1)}</a>`).join("")}</div>
${P.questions.map((q, i) => `<div class="card qcard" id="q${i}"><h3>${bn(i + 1)}. ${esc(q.q)}</h3>${q.o.map((o, k) => `<button class="opt" data-q="${i}" data-k="${k}"><i>${LETTER[k]}</i>${esc(o)}</button>`).join("")}</div>`).join("")}
<p class="sub" id="count" style="margin-top:16px"></p><button class="btn o w" id="submit">উত্তরপত্র জমা দিন</button></main>`;
  const paint = () => {
    $$(".opt").forEach((b) => b.classList.toggle("sel", ans[b.dataset.q] === +b.dataset.k));
    $$("#pal a").forEach((a) => a.classList.toggle("done", ans[a.dataset.i] != null));
    $("#count").textContent = `উত্তর দিয়েছেন ${bn(Object.keys(ans).length)}/${bn(n)}`;
  };
  const save = (final) => sb.rpc("save_exam_answers", { p_attempt: P.attempt_id, p_answers: ans, p_final: final });
  async function submit() {
    if (sending) return; sending = true; clearTimeout(saveT); $("#submit").disabled = true; $("#submit").textContent = "জমা হচ্ছে...";
    const { error } = await save(true);
    if (error) { sending = false; $("#submit").disabled = false; $("#submit").textContent = "আবার চেষ্টা করুন"; return toast("জমা হয়নি, ইন্টারনেট দেখুন", true); }
    clearInterval(timer); onbeforeunload = null; location.replace("exam.html?result=" + P.attempt_id);
  }
  $$(".opt").forEach((b) => b.onclick = () => {
    const q = b.dataset.q, k = +b.dataset.k;
    ans[q] === k ? delete ans[q] : ans[q] = k; paint();
    clearTimeout(saveT); saveT = setTimeout(() => save(false).then((r) => { if (r.error) toast("উত্তর সেভ হয়নি, ইন্টারনেট দেখুন", true); }), 700);
  });
  $("#submit").onclick = () => { if (confirm(`${bn(Object.keys(ans).length)}/${bn(n)}টি উত্তর দিয়েছেন। জমা দেবেন?`)) submit(); };
  const tick = () => {
    const s = Math.max(0, Math.round((end - Date.now()) / 1000));
    $("#tm").textContent = `${bn(Math.floor(s / 60))}:${String(s % 60).padStart(2, "0").replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d])}`;
    $("#tm").classList.toggle("low", s < 60);
    if (!s) submit();
  };
  onbeforeunload = () => true;
  paint(); timer = setInterval(tick, 1000); tick();
}

async function result(id) {
  const { data: r, error } = await sb.rpc("get_result", { p_attempt: id });
  if (error) return fail(error.message);
  app.innerHTML = `<main class="wrap sec" style="max-width:760px"><div class="card"><h1>${esc(r.title)}</h1><p><span class="chip ${r.passed ? "ok" : "bad"}">${r.passed ? "উত্তীর্ণ" : "অনুত্তীর্ণ"}</span></p>
<div class="stats" style="margin-top:12px"><div class="stat">প্রাপ্ত নম্বর<b>${bn(r.score)}/${bn(r.total)}</b></div><div class="stat">সঠিক<b>${bn(r.correct)}</b></div><div class="stat">ভুল<b>${bn(r.wrong)}</b></div><div class="stat">বাদ<b>${bn(r.skipped)}</b></div></div>
<div class="row-btns"><a class="btn" href="exam.html?id=${r.exam_id}">মেধা তালিকা / আবার দিন</a><a class="btn g" href="dashboard.html#results">আমার সব ফলাফল</a></div></div>
${r.paper ? r.paper.map((q, i) => `<div class="card qcard"><h3>${bn(i + 1)}. ${esc(q.q)}</h3>${q.o.map((o, k) => `<div class="opt ${k === q.a ? "ok" : r.answers[i] === k ? "no" : ""}"><i>${LETTER[k]}</i>${esc(o)}</div>`).join("")}${r.answers[i] == null ? '<p class="msg">উত্তর দেননি</p>' : ""}${q.e ? `<p class="note">ব্যাখ্যা: ${esc(q.e)}</p>` : ""}</div>`).join("") : '<p class="note">পরীক্ষার নির্ধারিত সময় শেষ হলে সঠিক উত্তর দেখা যাবে।</p>'}</main>`;
}

(async () => {
  if (!(await me())) return toLogin();
  if (param("result")) result(param("result")); else intro(param("id"));
})();
