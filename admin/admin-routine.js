// স্মার্ট রুটিন বিল্ডার: বাল্ক পেস্ট (প্রিভিউসহ) ও আলাদা আলাদা ক্লাস, দুটোই।
const BN_DIGIT = "০১২৩৪৫৬৭৮৯";
const en = (s) => String(s || "").replace(/[০-৯]/g, (d) => BN_DIGIT.indexOf(d));
const MONTHS = { "জানুয়ারি": 1, jan: 1, january: 1, "ফেব্রুয়ারি": 2, feb: 2, february: 2, "মার্চ": 3, mar: 3, march: 3, "এপ্রিল": 4, apr: 4, april: 4, "মে": 5, may: 5, "জুন": 6, jun: 6, june: 6, "জুলাই": 7, jul: 7, july: 7, "আগস্ট": 8, "আগষ্ট": 8, aug: 8, august: 8, "সেপ্টেম্বর": 9, sep: 9, sept: 9, september: 9, "অক্টোবর": 10, oct: 10, october: 10, "নভেম্বর": 11, nov: 11, november: 11, "ডিসেম্বর": 12, dec: 12, december: 12 };
function parseDate(s) {
  s = en(s).trim().toLowerCase();
  let m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = s.match(/(\d{1,2})\s*([^\d\s,]+)\s*,?\s*(\d{4})/);
  if (m && MONTHS[m[2]]) return `${m[3]}-${String(MONTHS[m[2]]).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return "";
}
const KEYS = { date: /^(তারিখ|date)$/i, time: /^(সময়|time)$/i, subject: /^(বিষয়|subject|শিরোনাম|title|ক্লাস)$/i, teacher: /^(শিক্ষক|teacher)$/i, type: /^(ধরন|type)$/i, class_link: /^(class\s*link|ক্লাস\s*লিংক|ক্লাস\s*লিঙ্ক|link|লিংক)$/i, group_link: /^(group\s*link|গ্রুপ\s*লিংক|গ্রুপ\s*লিঙ্ক)$/i, description: /^(বিবরণ|description|নোট)$/i };
// "তারিখ: ১০ ডিসেম্বর ২০২৬ / সময়: সকাল ১০টা / বিষয়: বাংলা ..." ব্লকগুলোকে সারিতে ভাঙা
function parseRoutine(text) {
  const rows = []; let cur = null;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim(); if (!line) continue;
    const i = line.search(/[:：]/); if (i < 1) continue;
    const key = Object.keys(KEYS).find((k) => KEYS[k].test(line.slice(0, i).trim())); if (!key) continue;
    const val = line.slice(i + 1).trim();
    if (key === "date" && (!cur || cur.date_raw)) { cur = { date_raw: val, date: parseDate(val) }; rows.push(cur); continue; }
    if (!cur) { cur = {}; rows.push(cur); }
    if (key === "date") { cur.date_raw = val; cur.date = parseDate(val); } else cur[key] = val;
  }
  return rows.map((r) => {
    const t = String(r.type || ""), kind = /exam|পরীক্ষা/i.test(t) ? "exam" : /notice|নোটিশ/i.test(t) ? "notice" : /holiday|ছুটি/i.test(t) ? "holiday" : "class";
    const [start, end] = String(r.time || "").split(/\s*[-–—]\s*|\s+থেকে\s+/);
    return { date: r.date || "", time: (start || "").trim(), end_time: (end || "").trim(), subject: r.subject || "", teacher: r.teacher || "", kind, class_type: /record|রেকর্ড/i.test(t) ? "recorded" : "live", class_link: r.class_link || "", group_link: r.group_link || "", description: r.description || "" };
  }).filter((r) => r.subject || r.date);
}

const KIND = { class: "ক্লাস", exam: "পরীক্ষা", notice: "নোটিশ", holiday: "ছুটি" };
const SAMPLE = `তারিখ: ১০ ডিসেম্বর ২০২৬
সময়: সকাল ১০টা
বিষয়: বাংলা
শিক্ষক: পল্টন স্যার
ধরন: Live Class
Class Link: https://meet.google.com/...
Group Link: https://facebook.com/groups/...

তারিখ: ১২ ডিসেম্বর ২০২৬
সময়: রাত ৮টা
বিষয়: ইংরেজি
শিক্ষক: পল্টন স্যার
ধরন: Live Class
Class Link: https://meet.google.com/...`;

V.events = async () => {
  const t = turn, courses = await courseList();
  const rows = await q(sb.from("events").select("*,event_links(class_link,group_link)").order("event_date", { ascending: false }));
  if (t !== turn) return;
  const cm = Object.fromEntries(courses.map((c) => [c.id, c])); try { if (eventCourse) { const { data: rp } = await sb.from("courses").select("routine_pdf_url").eq("id", eventCourse).maybeSingle(); if (rp) cm[eventCourse] = { ...cm[eventCourse], ...rp }; } } catch (e) { /* কলাম নেই */ }
  const list = rows.filter((r) => !eventCourse || r.course_id === eventCourse);
  const fields = [["title", "ক্লাস/পরীক্ষার নাম *"], ["subject", "বিষয়"], ["teacher", "শিক্ষক"], ["event_date", "তারিখ *", "date"], ["event_time", "শুরুর সময় (যেমন সকাল ১০টা)"], ["end_time", "শেষের সময়"],
    ["kind", "ধরন", "select", Object.entries(KIND)], ["class_type", "ক্লাসের ধরন", "select", [["live", "Live Class"], ["recorded", "Recorded"]]], ["status", "অবস্থা", "select", [["scheduled", "ঠিক আছে"], ["changed", "পরিবর্তিত"], ["cancelled", "বাতিল"]]],
    ["pdf_url", "📄 এই ক্লাসের PDF (ঐচ্ছিক — আপলোড বা লিংক)", "file"], ["class_link", "ক্লাস লিংক (শুধু ভর্তি শিক্ষার্থী দেখবে)", "url"], ["group_link", "গ্রুপ লিংক (শুধু ভর্তি শিক্ষার্থী দেখবে)", "url"], ["description", "বিবরণ", "area"], ["is_published", "ওয়েবসাইট ও স্টুডেন্ট ড্যাশবোর্ডে দেখান", "check"]];
  pane().innerHTML = `<h1>রুটিন ও ক্যালেন্ডার</h1><label for="ec">কোন কোর্সের রুটিন</label>${picker("ec", courses, eventCourse, "সব কোর্স")}
<div class="card" id="rpdf"><h3>📄 রুটিন PDF — প্রতিটি কোর্সের নিজস্ব রুটিন PDF</h3><p class="mute">প্রতিটি কোর্সের জন্য আলাদা রুটিন PDF দেওয়া যায়; ভর্তি শিক্ষার্থীরা ড্যাশবোর্ড ও কোর্স পেজে দেখতে ও ডাউনলোড করতে পারবে। একই PDF একাধিক কোর্সে দিতে নিচে কোর্স বাছুন।</p><div class="row-btns"><input id="rpdfu" type="url" placeholder="PDF লিংক (গুগল ড্রাইভ বা আপলোড)" value="${esc(eventCourse ? cm[eventCourse]?.routine_pdf_url || "" : "")}" style="flex:1;min-width:220px"><input type="file" data-up="rpdfu" accept="application/pdf,image/*"></div><details class="cpk-d" ${eventCourse ? "" : "open"}><summary>🗂 ${eventCourse ? "আরও কোর্সেও একই PDF দিন" : "যে কোর্সগুলোতে PDF দেবেন তা বাছুন"}</summary>${coursePicker("rpdf_more", courses.filter((c) => c.id !== eventCourse))}</details><div class="row-btns" style="margin-top:10px"><button class="btn o" id="rpdfs">PDF সেভ করুন</button></div></div>
<div class="pills" style="margin:14px 0"><button class="pill on" data-m="one">একটি একটি করে যোগ</button><button class="pill" data-m="bulk">একসাথে অনেক (পেস্ট)</button></div>
<form class="card" id="form"></form><div id="bulk" hidden></div><input id="find" placeholder="খুঁজুন..." style="margin-top:14px"><div id="list"></div>`;
  const links = (r) => (Array.isArray(r.event_links) ? r.event_links[0] : r.event_links) || {};
  function form(row) {
    const v = row ? { ...row, ...links(row) } : { kind: "class", class_type: "live", status: "scheduled", is_published: true };
    $("#form").innerHTML = `<h3>${row ? "সম্পাদনা" : "নতুন ক্লাস/ইভেন্ট"}</h3><div class="fields"><div><label for="f_course_id">কোর্স *</label>${picker("f_course_id", courses, row ? row.course_id : eventCourse, "সবার জন্য (সব কোর্স)")}</div>${fields.map((f) => field(f, v[f[0]])).join("")}</div>
${row ? "" : `<details class="cpk-d"><summary>➕ আরও কোর্সে একই ক্লাস যোগ করুন</summary>${coursePicker("ev_more", courses.filter((c) => c.id !== (eventCourse || "")))}</details>`}
<div class="row-btns" style="margin-top:14px"><button class="btn">${row ? "আপডেট করুন" : "যোগ করুন"}</button>${row ? '<button type="button" class="btn g" id="cancel">বাতিল</button>' : ""}</div>`;
    if (row) $("#cancel").onclick = () => form();
    $("#form").onsubmit = async (e) => {
      e.preventDefault();
      const o = readFields(fields), course_id = $("#f_course_id").value || null;
      if (!o.title || !o.event_date) return toast("নাম ও তারিখ দিন", true);
      const { class_link, group_link, ...ev } = o;
      ev.course_id = course_id; ev.wing_id = courses.find((c) => c.id === course_id)?.wing_id || null;
      const saved = row ? (await q(sb.from("events").update(ev).eq("id", row.id).select("id")))[0] : (await q(sb.from("events").insert(ev).select("id")))[0];
      await saveLinks(saved.id, class_link, group_link);
      const more = row ? [] : pickedCourses("ev_more").filter((c) => c !== course_id);
      for (const cid of more) { const n = (await q(sb.from("events").insert({ ...ev, course_id: cid, wing_id: courses.find((c) => c.id === cid)?.wing_id || null }).select("id")))[0]; await saveLinks(n.id, class_link, group_link); }
      toast(more.length ? bn(more.length + 1) + "টি কোর্সে যোগ হয়েছে" : "সেভ হয়েছে"); V.events();
    };
  }
  const saveLinks = async (id, c, g) => {
    if (c || g) await q(sb.from("event_links").upsert({ event_id: id, class_link: c, group_link: g }));
    else await q(sb.from("event_links").delete().eq("event_id", id));
  };
  form();
  const draw = () => {
    const s = $("#find").value.toLowerCase(), l = list.filter((r) => `${r.title} ${r.teacher || ""}`.toLowerCase().includes(s));
    $("#list").innerHTML = l.length ? l.map((r) => `<div class="item"><span><b>${esc(r.title)}</b><small>${esc(r.event_date)} ${esc(r.event_time || "")}${r.end_time ? " - " + esc(r.end_time) : ""} · ${KIND[r.kind] || r.kind} · ${esc(cm[r.course_id]?.title || "সবার জন্য")}${r.teacher ? " · " + esc(r.teacher) : ""}${r.status === "changed" ? " · পরিবর্তিত" : r.status === "cancelled" ? " · বাতিল" : ""}${links(r).class_link ? " · 🔗 লিংক আছে" : ""}</small></span>
<div class="acts"><button class="btn g sm" data-a="pub" data-id="${r.id}">${r.is_published ? "✓ প্রকাশিত" : "লুকানো"}</button><button class="btn g sm" data-a="edit" data-id="${r.id}">সম্পাদনা</button><button class="btn g sm" data-a="move" data-id="${r.id}">তারিখ বদল</button><button class="btn g sm" data-a="cancel" data-id="${r.id}">${r.status === "cancelled" ? "চালু করুন" : "বাতিল"}</button><button class="btn g sm" data-a="dup" data-id="${r.id}">কপি</button><button class="btn g sm" data-a="del" data-id="${r.id}">মুছুন</button></div></div>`).join("") : empty("কোনো রুটিন নেই।");
  };
  draw(); $("#find").oninput = draw;
  $("#list").onclick = async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    const r = rows.find((x) => x.id === b.dataset.id), a = b.dataset.a;
    if (a === "edit") { form(r); $("#form").scrollIntoView(); return; }
    if (a === "del") { if (!confirm(`"${r.title}" মুছে ফেলবেন?`)) return; await q(sb.from("events").delete().eq("id", r.id)); }
    if (a === "pub") await q(sb.from("events").update({ is_published: !r.is_published }).eq("id", r.id));
    if (a === "cancel") await q(sb.from("events").update({ status: r.status === "cancelled" ? "scheduled" : "cancelled" }).eq("id", r.id));
    if (a === "move") { const d = parseDate(prompt("নতুন তারিখ (যেমন ২০২৬-১২-১৫ বা ১৫ ডিসেম্বর ২০২৬)", r.event_date) || ""); if (!d) return; const tm = prompt("নতুন সময় (না বদলাতে চাইলে খালি রাখুন)", r.event_time || ""); await q(sb.from("events").update({ event_date: d, event_time: tm || r.event_time, status: "changed" }).eq("id", r.id)); }
    if (a === "dup") {
      const { id, created_at, event_links, ...copy } = r, d = new Date(r.event_date); d.setDate(d.getDate() + 7); copy.event_date = d.toLocaleDateString("en-CA"); copy.status = "scheduled";
      const n = (await q(sb.from("events").insert(copy).select("id")))[0]; await saveLinks(n.id, links(r).class_link, links(r).group_link); toast("এক সপ্তাহ পরের তারিখে কপি হয়েছে");
    }
    toast("সেভ হয়েছে"); V.events();
  };
  $("#rpdfs").onclick = async () => {
    const ids = [...new Set([eventCourse, ...pickedCourses("rpdf_more")].filter(Boolean))]; if (!ids.length) return toast("কোর্স বাছুন", true);
    const { error } = await sb.from("courses").update({ routine_pdf_url: $("#rpdfu").value.trim() || null }).in("id", ids);
    error ? toast(error.message + " (update-11.sql চালানো আছে?)", true) : toast(bn(ids.length) + "টি কোর্সে রুটিন PDF সেভ হয়েছে");
  };
  $("#ec").onchange = (e) => { eventCourse = e.target.value; V.events(); };
  // বাল্ক পেস্ট
  const bulk = $("#bulk"); let pre = [];
  const prev = () => {
    $("#bprev").innerHTML = pre.length ? `<div class="tablewrap"><table class="rt"><tr><th>তারিখ</th><th>সময়</th><th>বিষয়</th><th>শিক্ষক</th><th>ধরন</th><th>ক্লাস লিংক</th><th>গ্রুপ লিংক</th><th></th></tr>${pre.map((r, i) => `<tr><td><input type="date" data-i="${i}" data-k="date" value="${r.date}"></td><td><input data-i="${i}" data-k="time" value="${esc(r.time)}"></td><td><input data-i="${i}" data-k="subject" value="${esc(r.subject)}"></td><td><input data-i="${i}" data-k="teacher" value="${esc(r.teacher)}"></td>
<td><select data-i="${i}" data-k="kind">${Object.entries(KIND).map(([k, l]) => `<option value="${k}" ${k === r.kind ? "selected" : ""}>${l}</option>`).join("")}</select></td><td><input data-i="${i}" data-k="class_link" value="${esc(r.class_link)}"></td><td><input data-i="${i}" data-k="group_link" value="${esc(r.group_link)}"></td><td><button type="button" class="btn g sm" data-x="${i}">✕</button></td></tr>`).join("")}</table></div>
<p class="note">${pre.some((r) => !r.date) ? "⚠ লাল ঘরে তারিখ বোঝা যায়নি, ঠিক করে দিন। " : ""}${bn(pre.length)}টি ক্লাস পাওয়া গেছে। প্রয়োজনে ঘরে ঠিক করে নিন।</p><div class="row-btns"><label class="ck"><input type="checkbox" id="bpub" checked> সাথে সাথে প্রকাশ করুন</label><button class="btn" id="bsave">সব সেভ করুন</button></div>` : "";
  };
  bulk.innerHTML = `<div class="card"><h3>একসাথে রুটিন পেস্ট করুন</h3><details class="cpk-d"><summary>🗂 আরও কোর্সেও একই রুটিন প্রয়োগ করুন</summary>${coursePicker("bulk_more", courses.filter((c) => c.id !== (eventCourse || "")))}</details><p class="mute">কোর্স বেছে নিয়ে (উপরে) নিচের মতো করে লিখুন। প্রতিটি ক্লাস ফাঁকা লাইন দিয়ে আলাদা করুন।</p><textarea id="btext" rows="12" placeholder="${esc(SAMPLE)}"></textarea><div class="row-btns" style="margin-top:10px"><button class="btn o" id="bparse">প্রিভিউ দেখুন</button><button class="btn g" id="bsample">নমুনা বসান</button></div><div id="bprev"></div></div>`;
  $("#bsample").onclick = () => { $("#btext").value = SAMPLE; };
  $("#bparse").onclick = () => { pre = parseRoutine($("#btext").value); if (!pre.length) return toast("কিছু বোঝা যায়নি। নমুনার মতো লিখুন", true); prev(); };
  $("#bprev").onchange = (e) => { const i = e.target.dataset.i; if (i !== undefined) pre[i][e.target.dataset.k] = e.target.value; };
  $("#bprev").onclick = async (e) => {
    if (e.target.dataset.x !== undefined) { pre.splice(+e.target.dataset.x, 1); return prev(); }
    if (e.target.id !== "bsave") return;
    const targets = [...new Set([eventCourse, ...pickedCourses("bulk_more")].filter(Boolean))];
    if (!targets.length) return toast("উপরে কোন কোর্সের রুটিন তা বেছে নিন", true);
    if (pre.some((r) => !r.date || !r.subject)) return toast("প্রতিটি সারিতে তারিখ ও বিষয় দিন", true);
    const pub = $("#bpub").checked; let total = 0;
    for (const cid of targets) {
      const wing_id = cm[cid]?.wing_id || courses.find((c) => c.id === cid)?.wing_id || null;
      const saved = await q(sb.from("events").insert(pre.map((r) => ({ title: r.subject, subject: r.subject, teacher: r.teacher || null, event_date: r.date, event_time: r.time || null, end_time: r.end_time || null, kind: r.kind, class_type: r.class_type, description: r.description || null, course_id: cid, wing_id, status: "scheduled", is_published: pub }))).select("id"));
      const ls = saved.map((s, i) => ({ event_id: s.id, class_link: pre[i].class_link || null, group_link: pre[i].group_link || null })).filter((l) => l.class_link || l.group_link);
      if (ls.length) await q(sb.from("event_links").insert(ls));
      total += saved.length;
    }
    toast(targets.length > 1 ? `${bn(targets.length)}টি কোর্সে ${bn(pre.length)}টি করে রুটিন সেভ হয়েছে` : `${bn(total)}টি রুটিন সেভ হয়েছে`); V.events();
  };
  $(".pills").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; $$(".pills .pill").forEach((x) => x.classList.toggle("on", x === b)); $("#form").hidden = b.dataset.m === "bulk"; bulk.hidden = b.dataset.m !== "bulk"; };
};
