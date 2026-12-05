const id = param("id");
let O, C, G, S, M, done = new Set(), exams = [], cur = null;

async function load() {
  const [c, g, s, m] = await Promise.all([sb.from("courses").select("*,wings(name)").eq("id", id).maybeSingle(), sb.rpc("get_course", { p_course: id }), settings(), me()]);
  O = (await sb.rpc("public_overview")).data?.[id];
  if (!c.data) { $("#app").innerHTML = empty("কোর্স পাওয়া যায়নি।", '<a class="btn" href="index.html#courses">কোর্স তালিকা</a>'); return; }
  C = c.data; G = g.data || { lessons: [] }; S = s; M = m;
  if (M) {
    const [p, x] = await Promise.all([sb.from("lesson_progress").select("lesson_id"), sb.rpc("list_exams")]);
    done = new Set((p.data || []).map((r) => r.lesson_id));
    exams = (x.data || []).filter((e) => e.course_id === id);
  }
  draw();
}

function sideBox() {
  if (G.access) return '<div class="note">✅ আপনি এই কোর্সে যুক্ত আছেন। সব ক্লাস ও পরীক্ষা খোলা।</div><a class="btn w" href="dashboard.html">আমার প্রোফাইল</a>';
  if (G.status === "pending") return '<div class="note">⏳ আপনার পেমেন্ট যাচাই চলছে। অনুমোদনের পর কোর্স চালু হবে।</div>';
  if (!M) return `<a class="btn o w" href="login.html?next=${encodeURIComponent("course.html?id=" + id)}">লগইন করে ভর্তি হন</a>`;
  if (fee(C) <= 0) return '<button class="btn o w" id="go">ফ্রি ভর্তি হন</button><p class="msg" id="er"></p>';
  if (!S.bkash_number) return '<div class="note">অনলাইন পেমেন্ট এখনো চালু হয়নি। ভর্তির জন্য যোগাযোগ করুন।</div><a class="btn w" href="apply.html">ভর্তি আবেদন করুন</a>';
  return `${G.status === "rejected" ? '<div class="note">আগের পেমেন্ট যাচাই হয়নি। সঠিক TrxID দিয়ে আবার জমা দিন।</div>' : ""}
<div class="note">bKash <b>Send Money</b>: <b>${esc(S.bkash_number)}</b><br>টাকা: <b>৳${bn(fee(C))}</b></div>
<label for="trx">TrxID</label><input id="trx"><label for="ph">যে bKash নম্বর থেকে পাঠিয়েছেন</label><input id="ph" type="tel" placeholder="01XXXXXXXXX">
<p class="msg" id="er"></p><button class="btn o w" id="go">পেমেন্ট জমা দিন</button>`;
}

function summary() {
  if (!O) return "";
  const box = (l, v) => `<div class="stat">${l}<b>${v}</b></div>`;
  const KIND = { class: "🎬", exam: "📝", notice: "📢", holiday: "🌴" };
  const STATE = { changed: ["পরিবর্তিত", "wait"], cancelled: ["বাতিল", "bad"] };
  const head = (t) => `<h2 style="margin-top:22px;font-size:21px">${t}</h2>`;
  const open = new Set(exams.map((x) => x.id));
  return `<div class="stats" style="margin-top:16px">${box("ক্লাস হয়েছে", bn(O.done))}${O.total ? box("বাকি আছে", bn(Math.max(0, O.total - O.done))) : ""}${box("নোট", bn(O.notes))}${box("পরীক্ষা", bn(O.exams.length))}${box("শিক্ষার্থী", bn(O.students))}</div>
${head("ক্লাস রুটিন")}${O.routine.length ? O.routine.map((r) => `<div class="item"><span>${KIND[r.kind] || "📌"} ${esc(r.title)}<small>${new Date(r.date + "T00:00").toLocaleDateString("bn-BD", { weekday: "long", day: "numeric", month: "long" })} ${esc(r.time || "")}</small></span>${STATE[r.status] ? `<span class="chip ${STATE[r.status][1]}">${STATE[r.status][0]}</span>` : ""}</div>`).join("") : empty("রুটিন শীঘ্রই দেওয়া হবে।")}
${O.exams.length ? head("পরীক্ষাসমূহ") + O.exams.map((x) => { const t = `<span>${open.has(x.id) ? "📝" : "🔒"} ${esc(x.title)}<small>${x.kind === "written" ? "লিখিত" : "MCQ"}${x.starts_at ? " · " + day(x.starts_at) : ""}</small></span>`; return open.has(x.id) ? `<a class="item" href="exam.html?id=${x.id}">${t}<span class="btn sm">পরীক্ষা দিন</span></a>` : `<div class="item">${t}<span class="chip">শুধু ব্যাচের শিক্ষার্থী</span></div>`; }).join("") : ""}`;
}

function draw() {
  const ls = G.lessons || [];
  if (!ls.some((l) => l.id === cur)) cur = (ls.find((l) => !l.locked && !done.has(l.id)) || ls.find((l) => !l.locked))?.id || null;
  const L = ls.find((l) => l.id === cur), em = L ? embed(L.video_url) : "";
  const n = ls.filter((l) => done.has(l.id)).length, pct = ls.length ? Math.round(n / ls.length * 100) : 0;
  $("#app").innerHTML = `<small class="tag">${esc(C.wings?.name || "")}</small><h1>${esc(C.title)}</h1><p class="sub">${esc(C.short_description || "")}</p>
<div class="two"><div><div class="player">${em ? `<iframe src="${esc(em)}" title="${esc(L.title)}" allowfullscreen></iframe>` : `<p>${ls.length ? "ক্লাস দেখতে একটি লেসন বেছে নিন" : "লেসন শীঘ্রই যোগ হবে"}</p>`}</div>
${L ? `<div class="head" style="margin-top:10px"><b>${esc(L.title)}</b><div class="acts">${url(L.video_url) && !em ? `<a class="btn g sm" target="_blank" rel="noopener" href="${esc(L.video_url)}">ক্লাস খুলুন</a>` : ""}${url(L.notes_url) ? `<a class="btn g sm" target="_blank" rel="noopener" href="${esc(L.notes_url)}">নোট / PDF</a>` : ""}${M && G.access ? `<button class="btn sm" id="done">${done.has(cur) ? "✓ সম্পন্ন" : "সম্পন্ন চিহ্নিত করুন"}</button>` : ""}</div></div>` : ""}
${G.access && ls.length ? `<div class="progress"><i style="width:${pct}%"></i></div><small>অগ্রগতি ${bn(pct)}%</small>` : ""}
<h2 style="margin-top:22px;font-size:21px">লেসন (${bn(ls.length)})</h2>
${ls.map((l, i) => `<button class="item ${l.id === cur ? "on" : ""}" data-id="${l.id}"><span>${l.locked ? "🔒" : done.has(l.id) ? "✅" : "▶"} ${bn(i + 1)}. ${esc(l.title)}</span>${l.is_preview && !G.access ? '<span class="chip ok">ফ্রি</span>' : ""}</button>`).join("")}
${summary()}
${C.description ? `<h2 style="margin-top:22px;font-size:21px">কোর্স সম্পর্কে</h2><p style="white-space:pre-wrap">${esc(C.description)}</p>` : ""}</div>
<aside class="card side"><div class="price">${priceHtml(C)}</div><p class="sub">${esc(C.duration || "")}</p>${sideBox()}</aside></div>`;
  $$("button.item").forEach((b) => b.onclick = () => {
    if (ls.find((l) => l.id === b.dataset.id).locked) return toast("এই লেসন দেখতে কোর্সে ভর্তি হতে হবে", true);
    cur = b.dataset.id; draw(); scrollTo({ top: 0, behavior: "smooth" });
  });
  if ($("#done")) $("#done").onclick = async () => {
    const has = done.has(cur), t = sb.from("lesson_progress");
    const { error } = has ? await t.delete().eq("lesson_id", cur).eq("user_id", M.user.id) : await t.insert({ lesson_id: cur, user_id: M.user.id });
    if (error) return toast(error.message, true);
    has ? done.delete(cur) : done.add(cur); draw();
  };
  if ($("#go")) $("#go").onclick = async () => {
    $("#go").disabled = true;
    const r = await sb.rpc("enroll_course", { p_course: id, p_trx: $("#trx")?.value || null, p_phone: $("#ph")?.value || null });
    if (r.error) { $("#er").textContent = r.error.message; $("#go").disabled = false; return; }
    toast(r.data === "active" ? "ভর্তি সম্পন্ন!" : "জমা হয়েছে, যাচাই চলছে"); load();
  };
}
load();
