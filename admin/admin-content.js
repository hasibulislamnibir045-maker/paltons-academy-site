// বিজ্ঞাপন ব্যানার + কোর্স কনটেন্ট ম্যানেজার (কোর্সের সব ক্লাস, PDF, রুটিন, পরীক্ষা এক জায়গায়)

// ---------- বিজ্ঞাপন ব্যানার ----------
const THEMES = [["indigo", "নীল-বেগুনি"], ["orange", "কমলা"], ["green", "সবুজ"], ["rose", "গোলাপি-লাল"], ["violet", "বেগুনি"], ["blue", "আকাশি"]];
const BN_ICON = { offer: "🔥", book: "📖", course: "🎓", notice: "📢" };
const bannerHtml = (b) => `<div class="bn bn-${esc(b.theme || "indigo")}">${b.image_url ? `<img src="${esc(b.image_url)}" alt="">` : `<span class="bn-ic">${BN_ICON[b.kind] || "✨"}</span>`}<span class="bn-t">${b.badge ? `<em>${esc(b.badge)}</em>` : ""}<b>${esc(b.title || "ব্যানারের শিরোনাম")}</b>${b.subtitle ? `<small>${esc(b.subtitle)}</small>` : ""}</span>${b.button_text ? `<span class="bn-b">${esc(b.button_text)} →</span>` : ""}</div>`;
const isoLocal = (d) => (d ? new Date(new Date(d) - new Date(d).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "");

V.banners = async () => {
  const F = [["title", "শিরোনাম * (যেমন: শীতকালীন ভর্তি অফার)"], ["subtitle", "ছোট লেখা"], ["badge", "ট্যাগ (যেমন: নতুন, ২০% ছাড়)"], ["button_text", "বাটনের লেখা (যেমন: কোর্স দেখুন)"], ["link_url", "বাটনের লিংক (যেমন: courses.html বা https://...)"],
    ["placement", "কোথায় দেখাবে", "select", [["home", "হোমপেজ"], ["books", "বইঘর"]]], ["kind", "ধরন", "select", [["offer", "🔥 অফার"], ["book", "📖 নতুন বই"], ["course", "🎓 নতুন কোর্স"], ["notice", "📢 নোটিশ"]]], ["theme", "রঙ", "select", THEMES],
    ["image_url", "ছবি (ঐচ্ছিক)", "file"], ["sort_order", "ক্রম (ছোট আগে)", "number"], ["starts_at", "শুরুর সময় (ঐচ্ছিক)", "datetime-local"], ["ends_at", "শেষ সময় (ঐচ্ছিক)", "datetime-local"], ["is_published", "চালু রাখুন", "check"]];
  await crud({ table: "site_banners", title: "বিজ্ঞাপন ব্যানার", name: "title", flag: "is_published", order: "sort_order", asc: true,
    sub: (r) => `${r.placement === "books" ? "বইঘর" : "হোমপেজ"} · ${(THEMES.find((t) => t[0] === r.theme) || [])[1] || ""}${r.ends_at ? " · শেষ " + day(r.ends_at) : ""}`,
    defaults: { placement: "home", kind: "offer", theme: "indigo", is_published: true, sort_order: 0 }, fields: F,
    view: (r) => ({ ...r, starts_at: isoLocal(r.starts_at), ends_at: isoLocal(r.ends_at) }),
    prepare: (o) => ({ ...o, sort_order: o.sort_order ?? 0, starts_at: o.starts_at ? new Date(o.starts_at).toISOString() : null, ends_at: o.ends_at ? new Date(o.ends_at).toISOString() : null }),
    extra: `<p class="sub">অফার, নতুন বই বা নতুন কোর্সের বিজ্ঞাপন এখান থেকে দিন। হোমপেজ ও বইঘরের ওপরে স্লাইডার আকারে দেখাবে। নিচে লাইভ প্রিভিউ।</p><div class="bnprev" id="bnprev"></div>` });
  const rows = await q(sb.from("site_banners").select("*").order("sort_order"));
  const prev = () => { const g = (k) => $("#f_" + k); if (!g("title")) return; const b = { title: g("title").value, subtitle: g("subtitle").value, badge: g("badge").value, button_text: g("button_text").value, kind: g("kind").value, theme: g("theme").value, image_url: g("image_url").value }; $("#bnprev").innerHTML = bannerHtml(b); };
  prev(); $("#form").addEventListener("input", prev); $("#form").addEventListener("change", prev);
  new MutationObserver(prev).observe($("#form"), { childList: true });
  if (!rows.length) $("#list").insertAdjacentHTML("afterbegin", '<p class="note">এখনো কোনো ব্যানার নেই। উপরের ফর্ম থেকে প্রথম অফারটি যোগ করুন।</p>');
};

// ---------- কোর্স কনটেন্ট ----------
let ccCourse = "";
V.coursecontent = async () => {
  const t = turn, courses = await courseList();
  if (!courses.length) { pane().innerHTML = "<h1>কোর্স কনটেন্ট</h1>" + empty("আগে একটি কোর্স যোগ করুন।", '<a class="btn" href="#courses">কোর্স যোগ করুন</a>'); return; }
  if (!courses.some((c) => c.id === ccCourse)) ccCourse = courses[0].id;
  const course = courses.find((c) => c.id === ccCourse);
  const [lessons, events, exams, en] = await Promise.all([
    q(sb.from("lessons").select("*").eq("course_id", ccCourse).order("sort_order")), q(sb.from("events").select("*").eq("course_id", ccCourse).order("event_date")),
    q(sb.from("exams").select("id,title,kind,is_published,starts_at").eq("course_id", ccCourse)), q(sb.from("enrollments").select("id,status").eq("course_id", ccCourse))]);
  if (t !== turn) return;
  const evBy = Object.fromEntries(events.filter((e) => e.lesson_id).map((e) => [e.lesson_id, e]));
  const F = [["title", "লেসনের নাম *"], ["video_url", "ভিডিও লিংক (YouTube Unlisted / Drive)", "url"], ["notes_url", "নোট / PDF (লিংক দিন বা আপলোড করুন)", "file"], ["sort_order", "ক্রম", "number"], ["class_date", "ক্লাসের তারিখ (দিলে রুটিনে নিজে যুক্ত হবে)", "date"], ["class_time", "সময় (যেমন সন্ধ্যা ৭টা)"], ["description", "লেসনে কী কী আছে (বিবরণ)", "area"], ["is_preview", "ফ্রি প্রিভিউ (ভর্তি ছাড়াই দেখা যাবে)", "check"]];
  const stat = (l, v, c) => `<div class="stat k${c}">${l}<b>${bn(v)}</b></div>`;
  const KIND = { class: "🎬", exam: "📝", notice: "📢", holiday: "🌴" };
  pane().innerHTML = `<div class="head"><h1>কোর্স কনটেন্ট</h1><a class="btn g sm" target="_blank" href="../course.html?id=${ccCourse}">কোর্স পেজ দেখুন ↗</a></div>
<label for="cc">কোন কোর্স</label>${picker("cc", courses, ccCourse, "কোর্স বাছুন")}
<div class="stats ccst">${stat("মোট লেসন", lessons.length, 1)}${stat("ভিডিও আছে", lessons.filter((l) => l.video_url).length, 2)}${stat("PDF / নোট", lessons.filter((l) => l.notes_url).length, 3)}${stat("রুটিন", events.length, 4)}${stat("পরীক্ষা", exams.length, 5)}${stat("শিক্ষার্থী", en.filter((e) => e.status === "active").length, 6)}</div>
<form class="card" id="lf"></form>
<h3 class="sech">🎬 লেসন ও PDF (${bn(lessons.length)})</h3><div id="ll">${lessons.length ? lessons.map((l, i) => { const e = evBy[l.id]; return `<div class="item les"><span><b>${bn(i + 1)}. ${esc(l.title)}</b>
<small>${l.video_url ? "🎬 ভিডিও আছে" : "⚠ ভিডিও নেই"} · ${l.notes_url ? `📄 <a target="_blank" rel="noopener" href="${esc(l.notes_url)}">PDF/নোট</a>` : "📄 PDF নেই"}${l.is_preview ? " · 🆓 ফ্রি প্রিভিউ" : ""}${e ? ` · 📅 ${esc(e.event_date)} ${esc(e.event_time || "")}` : ""}</small>${l.description ? `<small class="ld">${esc(l.description).slice(0, 140)}</small>` : ""}</span>
<div class="acts"><label class="btn g sm upl">📎 PDF যোগ করুন<input type="file" hidden accept="application/pdf,image/*" data-pdf="${l.id}"></label><button class="btn g sm" data-a="multi" data-id="${l.id}">🗂 একাধিক কোর্সে</button><button class="btn g sm" data-a="edit" data-id="${l.id}">এডিট</button><button class="btn d sm" data-a="del" data-id="${l.id}">মুছুন</button></div><div class="mpdf" id="mp_${l.id}" hidden></div></div>`; }).join("") : empty("এই কোর্সে এখনো কোনো লেসন নেই। উপরের ফর্ম থেকে যোগ করুন।")}</div>
<h3 class="sech">📅 কোর্সের রুটিন (${bn(events.length)}) <a class="btn g sm" href="#events" data-ec="${ccCourse}">রুটিন পেজে যান</a></h3>${events.length ? events.map((e) => `<div class="item"><span>${KIND[e.kind] || "📌"} ${esc(e.title)}<small>${esc(e.event_date)} ${esc(e.event_time || "")}${e.status === "changed" ? " · পরিবর্তিত" : e.status === "cancelled" ? " · বাতিল" : ""}${e.lesson_id ? " · লেসনের সাথে যুক্ত" : ""}</small></span></div>`).join("") : empty("রুটিন নেই।")}
<h3 class="sech">📝 এই কোর্সের পরীক্ষা (${bn(exams.length)}) <a class="btn g sm" href="#exams">পরীক্ষা পেজে যান</a></h3>${exams.length ? exams.map((x) => `<div class="item"><span>${x.kind === "written" ? "✍️" : "📝"} ${esc(x.title)}<small>${x.kind === "written" ? "লিখিত" : "MCQ"}${x.starts_at ? " · " + day(x.starts_at) : ""}</small></span><span class="chip ${x.is_published ? "ok" : "wait"}">${x.is_published ? "প্রকাশিত" : "খসড়া"}</span></div>`).join("") : empty("এই কোর্সের কোনো পরীক্ষা নেই।")}`;

  $("#cc").onchange = (e) => { if (e.target.value) { ccCourse = e.target.value; V.coursecontent(); } };
  const others = courses.filter((c) => c.id !== ccCourse);
  const form = (row) => {
    const ev = row && evBy[row.id], v = row ? { ...row, class_date: ev?.event_date || "", class_time: ev?.event_time || "" } : { sort_order: (lessons.at(-1)?.sort_order || 0) + 1 };
    $("#lf").innerHTML = `<h3>${row ? "লেসন এডিট" : "নতুন লেসন যোগ করুন"}</h3><div class="fields">${F.map((f) => field(f, v[f[0]])).join("")}</div>${row ? `<details class="cpk-d"><summary>📋 এই লেসন অন্য কোর্সেও কপি করুন</summary>${coursePicker("lf_copy", others)}<button type="button" class="btn o sm" id="lcopy" style="margin-top:8px">বাছা কোর্সে কপি করুন</button></details>` : `<details class="cpk-d"><summary>➕ এই লেসনটি আরও যেসব কোর্সে যোগ হবে</summary>${coursePicker("lf_more", others)}</details>`}<div class="row-btns" style="margin-top:14px"><button class="btn">${row ? "আপডেট করুন" : "যোগ করুন"}</button>${row ? '<button type="button" class="btn g" id="lcancel">বাতিল</button>' : ""}</div>`;
    if (row) $("#lcancel").onclick = () => form();
    if (row) $("#lcopy").onclick = async () => {
      const to = pickedCourses("lf_copy"); if (!to.length) return toast("কোন কোর্সে কপি হবে তা বাছুন", true);
      const { id, created_at, course_id, ...base } = row, ev = evBy[row.id];
      await lessonToCourses(base, to, ev ? { date: ev.event_date, time: ev.event_time } : null); toast(bn(to.length) + "টি কোর্সে কপি হয়েছে"); V.coursecontent();
    };
    $("#lf").onsubmit = async (e) => {
      e.preventDefault();
      const { class_date, class_time, ...o } = readFields(F);
      if (!o.title) return toast("লেসনের নাম দিন", true);
      o.sort_order = o.sort_order ?? (lessons.at(-1)?.sort_order || 0) + 1; o.course_id = ccCourse;
      let id = row?.id;
      if (row) await q(sb.from("lessons").update(o).eq("id", id)); else id = (await q(sb.from("lessons").insert(o).select("id").single())).id;
      const evRow = { title: o.title, course_id: ccCourse, wing_id: course.wing_id || null, event_date: class_date, event_time: class_time, kind: "class", lesson_id: id };
      const old = events.find((x) => x.lesson_id === id);
      if (class_date) await q(old ? sb.from("events").update({ title: o.title, event_date: class_date, event_time: class_time }).eq("id", old.id) : sb.from("events").insert({ ...evRow, status: "scheduled", is_published: true }));
      else if (old) await q(sb.from("events").delete().eq("id", old.id));
      const more = row ? [] : pickedCourses("lf_more");
      if (more.length) await lessonToCourses(o, more, class_date ? { date: class_date, time: class_time } : null);
      toast(more.length ? bn(more.length + 1) + "টি কোর্সে যোগ হয়েছে" : class_date ? "সেভ হয়েছে, রুটিনেও যুক্ত হয়েছে" : "সেভ হয়েছে"); V.coursecontent();
    };
  };
  form();
  $("#ll").onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const l = lessons.find((x) => x.id === b.dataset.id);
    if (b.dataset.a === "multi") {
      const box = $("#mp_" + l.id); box.hidden = !box.hidden; if (box.hidden || box.innerHTML) return;
      box.innerHTML = `<p class="sub">${l.notes_url ? "এই লেসনের PDF/নোট" : "⚠ আগে এই লেসনে PDF যোগ করুন (বা আপলোড করুন) — নইলে শুধু লেসন কপি হবে"} যে কোর্সগুলোতে একই নামের লেসন আছে সেখানে বসবে, না থাকলে লেসনটি কপি হবে।</p>${coursePicker("mpc_" + l.id, others)}<button type="button" class="btn o sm" data-a="mpush" data-id="${l.id}" style="margin-top:8px">বাছা কোর্সে দিন</button>`; return;
    }
    if (b.dataset.a === "mpush") { const n = await pushLesson(l, pickedCourses("mpc_" + l.id)); if (n) { toast(bn(n) + "টি কোর্সে দেওয়া হয়েছে"); V.coursecontent(); } return; }
    if (b.dataset.a === "edit") { form(l); $("#lf").scrollIntoView({ behavior: "smooth" }); return; }
    if (!confirm(`"${l.title}" মুছে ফেলবেন? এর রুটিনও মুছে যাবে।`)) return;
    await q(sb.from("events").delete().eq("lesson_id", l.id)); await q(sb.from("lessons").delete().eq("id", l.id)); toast("মুছে গেছে"); V.coursecontent();
  };
  // একই নামের লেসনে PDF বসানো, না থাকলে লেসন কপি
  const pushLesson = async (l, ids) => {
    if (!ids.length) { toast("কোন কোর্সে দেবেন তা বাছুন", true); return 0; }
    for (const cid of ids) {
      const ex = await q(sb.from("lessons").select("id").eq("course_id", cid).eq("title", l.title).limit(1));
      if (ex[0]) { if (l.notes_url) await q(sb.from("lessons").update({ notes_url: l.notes_url }).eq("id", ex[0].id)); }
      else { const { id, created_at, course_id, ...base } = l; await lessonToCourses(base, [cid]); }
    }
    return ids.length;
  };
  $("#ll").onchange = async (e) => {
    const inp = e.target.closest("[data-pdf]"), file = inp?.files[0]; if (!file) return;
    if (file.size > 10 * 1024 * 1024) return toast("১০ MB-এর ছোট ফাইল দিন", true);
    const name = crypto.randomUUID() + "." + (file.name.split(".").pop() || "pdf").toLowerCase().replace(/[^a-z0-9]/g, "");
    toast("আপলোড হচ্ছে...");
    const up = await sb.storage.from("files").upload(name, file);
    if (up.error) return toast("আপলোড হয়নি: " + up.error.message, true);
    await q(sb.from("lessons").update({ notes_url: sb.storage.from("files").getPublicUrl(name).data.publicUrl }).eq("id", inp.dataset.pdf));
    const url0 = sb.storage.from("files").getPublicUrl(name).data.publicUrl, l0 = lessons.find((x) => x.id === inp.dataset.pdf), more = document.getElementById("mpc_" + inp.dataset.pdf) ? pickedCourses("mpc_" + inp.dataset.pdf) : [];
    if (l0 && more.length) await pushLesson({ ...l0, notes_url: url0 }, more);
    toast(more.length ? "PDF " + bn(more.length + 1) + "টি কোর্সে যুক্ত হয়েছে" : "PDF যুক্ত হয়েছে"); V.coursecontent();
  };
  document.querySelector("[data-ec]")?.addEventListener("click", () => { eventCourse = ccCourse; });
};
