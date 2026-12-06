// ড্যাশবোর্ডের অ্যানালিটিক্স: তারিখ ফিল্টার, চার্ট, সাম্প্রতিক তালিকা
const baseHome = V.home;
let range = "30";
V.home = async () => {
  await baseHome();
  const t = turn, host = $(".stats");
  if (!host) return;
  const [en, pr, at, ad, ex, cs] = await Promise.all([
    sb.from("enrollments").select("id,user_id,course_id,status,amount,created_at").order("created_at", { ascending: false }).limit(2000).then((r) => r.data || []),
    sb.from("profiles").select("id,full_name,created_at,role").eq("role", "student").limit(5000).then((r) => r.data || []),
    sb.from("attempts").select("id,exam_id,user_id,submitted_at").not("submitted_at", "is", null).order("submitted_at", { ascending: false }).limit(3000).then((r) => r.data || []),
    sb.from("admissions").select("*,courses(title)").eq("status", "pending").order("created_at", { ascending: false }).limit(6).then((r) => r.data || []),
    sb.from("exams").select("id,title").then((r) => r.data || []), sb.from("courses").select("id,title").then((r) => r.data || [])]);
  if (t !== turn) return;
  const now = new Date(), startOf = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()), from = range === "all" ? new Date(0) : range === "today" ? startOf(now) : range === "month" ? new Date(now.getFullYear(), now.getMonth(), 1) : range === "custom" ? new Date($("#r1")?.value || 0) : new Date(Date.now() - (+range) * 864e5);
  const to = range === "custom" && $("#r2")?.value ? new Date(new Date($("#r2").value).getTime() + 864e5) : new Date(Date.now() + 864e5);
  const inR = (d) => { const x = new Date(d); return x >= from && x < to; };
  const paid = en.filter((x) => x.status === "active"), pend = en.filter((x) => x.status === "pending");
  const sum = (l) => l.reduce((a, x) => a + (+x.amount || 0), 0);
  const monthKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`; };
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1); return { k: monthKey(d), l: d.toLocaleDateString("bn-BD", { month: "short" }) }; });
  const bars = (data, color, fmt = bn) => { const max = Math.max(1, ...data.map((d) => d.v)); return `<div class="bars">${data.map((d) => `<div class="bar"><b>${d.v ? fmt(d.v) : ""}</b><i style="height:${Math.max(3, d.v / max * 100)}%;background:${color}"></i><span>${esc(d.l)}</span></div>`).join("")}</div>`; };
  const cm = Object.fromEntries(cs.map((c) => [c.id, c.title])), em = Object.fromEntries(ex.map((e) => [e.id, e.title])), pm = Object.fromEntries(pr.map((p) => [p.id, p.full_name]));
  const rev = months.map((m) => ({ l: m.l, v: sum(paid.filter((x) => monthKey(x.created_at) === m.k)) }));
  const grow = months.map((m) => ({ l: m.l, v: pr.filter((x) => monthKey(x.created_at) === m.k).length }));
  const byCourse = cs.map((c) => ({ l: c.title.slice(0, 10), v: paid.filter((x) => x.course_id === c.id).length })).sort((a, b) => b.v - a.v).slice(0, 6);
  const days = Array.from({ length: 7 }, (_, i) => { const d = startOf(new Date(Date.now() - (6 - i) * 864e5)); return { d, l: d.toLocaleDateString("bn-BD", { day: "numeric" }) }; });
  const part = days.map(({ d, l }) => ({ l, v: at.filter((a) => startOf(new Date(a.submitted_at)).getTime() === d.getTime()).length }));
  const html = `<section class="an"><div class="anh"><h3>পরিসংখ্যান</h3><div class="pills" id="rng">${[["today", "আজ"], ["7", "৭ দিন"], ["30", "৩০ দিন"], ["month", "এই মাস"], ["all", "সব"], ["custom", "তারিখ বাছুন"]].map(([k, l]) => `<button class="pill ${k === range ? "on" : ""}" data-r="${k}">${l}</button>`).join("")}</div>${range === "custom" ? '<span class="cr"><input type="date" id="r1"> থেকে <input type="date" id="r2"><button class="btn sm" id="rgo">দেখুন</button></span>' : ""}</div>
<div class="stats"><a class="stat" href="#students">নতুন শিক্ষার্থী<b>${bn(pr.filter((x) => inR(x.created_at)).length)}</b></a><a class="stat" href="#payments">আয় (এই সময়)<b>৳${bn(sum(paid.filter((x) => inR(x.created_at))))}</b></a><a class="stat" href="#payments">পেন্ডিং পেমেন্ট<b>${bn(pend.length)}<small> · ৳${bn(sum(pend))}</small></b></a><a class="stat" href="#students">অ্যাক্টিভ শিক্ষার্থী<b>${bn(new Set(paid.map((x) => x.user_id)).size)}</b></a><a class="stat" href="#exams">পরীক্ষা (এই সময়)<b>${bn(at.filter((x) => inR(x.submitted_at)).length)}</b></a></div>
<div class="charts"><div class="card"><h4>মাসিক আয়</h4>${bars(rev, "#16a34a", (v) => "৳" + bn(v))}</div><div class="card"><h4>কোর্সভিত্তিক ভর্তি</h4>${bars(byCourse, "#4338ca")}</div><div class="card"><h4>শিক্ষার্থী বৃদ্ধি</h4>${bars(grow, "#ea580c")}</div><div class="card"><h4>পরীক্ষায় অংশগ্রহণ (শেষ ৭ দিন)</h4>${bars(part, "#dc2626")}</div></div>
<div class="charts"><div class="card"><h4>সাম্প্রতিক পেমেন্ট</h4>${paid.slice(0, 5).map((x) => `<div class="mrow"><span>${esc(pm[x.user_id] || "শিক্ষার্থী")}<small>${esc(cm[x.course_id] || "")}</small></span><b>৳${bn(x.amount || 0)}</b></div>`).join("") || '<p class="mute">এখনো নেই</p>'}</div>
<div class="card"><h4>পেন্ডিং আবেদন</h4>${ad.map((x) => `<div class="mrow"><span>${esc(x.name || x.full_name || x.email || "আবেদনকারী")}<small>${esc(x.courses?.title || "")}</small></span><a class="btn g sm" href="#admissions">দেখুন</a></div>`).join("") || '<p class="mute">কোনো আবেদন বাকি নেই</p>'}</div>
<div class="card"><h4>সাম্প্রতিক কার্যক্রম</h4>${[...at.slice(0, 4).map((a) => ({ at: a.submitted_at, t: `${pm[a.user_id] || "শিক্ষার্থী"} পরীক্ষা দিয়েছে: ${em[a.exam_id] || ""}` })), ...en.slice(0, 4).map((x) => ({ at: x.created_at, t: `${pm[x.user_id] || "শিক্ষার্থী"} ভর্তি: ${cm[x.course_id] || ""}` }))].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6).map((x) => `<div class="mrow"><span>${esc(x.t)}<small>${day(x.at)}</small></span></div>`).join("") || '<p class="mute">এখনো নেই</p>'}</div></div></section>
<div class="row-btns qa" style="margin-bottom:20px"><a class="btn" href="#courses">+ নতুন কোর্স</a><a class="btn o" href="#exams">+ নতুন পরীক্ষা</a><a class="btn g" href="#events">+ রুটিন তৈরি</a><a class="btn g" href="#qbank">+ নোট ও PDF</a><a class="btn g" href="#qbank">+ প্রশ্নব্যাংক</a><a class="btn g" href="#notices">+ নোটিশ</a><a class="btn g" href="#books">+ বই</a></div>`;
  host.insertAdjacentHTML("beforebegin", html);
  host.remove(); $$(".adm .row-btns").forEach((r) => { if (!r.classList.contains("qa") && r.nextElementSibling?.tagName === "H3") r.remove(); });
  $("#rng").onclick = (e) => { const b = e.target.closest("button"); if (b) { range = b.dataset.r; if (range !== "custom") V.home(); else { V.home(); } } };
  if ($("#rgo")) $("#rgo").onclick = () => { range = "custom"; const a = $("#r1").value, b = $("#r2").value; V.home().then(() => { $("#r1").value = a; $("#r2").value = b; }); };
};
