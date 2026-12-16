// মডেল টেস্ট: শুধু category='model' পরীক্ষা, উইং অনুযায়ী
(async () => {
  const k0 = WINGS[param("w")] ? param("w") : "";
  let data = [], error, M, mine = [], meta = {};
  try {
    const [r, m, mt] = await Promise.all([allCourses(), me(), examMeta()]);
    data = r.data || []; error = r.error; M = m; meta = mt;
    if (M) mine = (await sb.rpc("list_exams")).data || [];
  } catch (e) { error = e; }
  if (error && !data.length) { $("#list").innerHTML = loadErr(); return; }
  const open = new Set(mine.map((x) => x.id));
  const rows = [];
  data.forEach((c) => (c.o?.exams || []).filter((x) => x.kind !== "written" && isModel(x, meta)).forEach((x) => rows.push({ ...x, ...(open.size ? mine.find((m) => m.id === x.id) : {}), course: c.title, cid: c.id, wing: wingOf(c) })));
  mine.filter((x) => x.kind !== "written" && isModel(x, meta) && !rows.some((r) => r.id === x.id)).forEach((x) => rows.push({ ...x, course: x.course || "ফ্রি পরীক্ষা", wing: "" }));
  const cnt = { all: rows.length }; Object.keys(WINGS).forEach((w) => (cnt[w] = rows.filter((r) => r.wing === w).length));
  $("#wchips").innerHTML = wingChips(k0, "modeltest.html", cnt);
  const list = rows.filter((r) => !k0 || r.wing === k0);
  $("#list").innerHTML = list.length ? `<div class="mtgrid">${list.map((x) => {
    const ok = open.has(x.id), w = WINGS[x.wing];
    return `<div class="mt-row ${x.wing}"><i>${w?.icon || "📝"}</i><span><b>${esc(x.title)}</b><small>${esc(x.course)}${x.starts_at ? " · " + day(x.starts_at) : ""}${x.questions ? " · " + bn(x.questions) + "টি প্রশ্ন" : ""}${x.duration_min ? " · " + bn(x.duration_min) + " মিনিট" : ""}</small></span>
${ok ? `<a class="btn o sm" href="exam.html?id=${x.id}">পরীক্ষা দিন</a>` : x.cid ? `<a class="btn g sm" href="course.html?id=${x.cid}">🔒 কোর্সে ভর্তি হোন</a>` : `<a class="btn g sm" href="login.html?next=${encodeURIComponent("modeltest.html")}">লগইন</a>`}</div>`;
  }).join("")}</div>` : empty("এই উইংয়ে এখনো মডেল টেস্ট যোগ হয়নি। (অ্যাডমিন: পরীক্ষা যোগ করার সময় ‘মডেল টেস্ট’ মেনু ব্যবহার করুন)");
  reveal();
})();
