// কোর্স পেজ: ৬টি সেকশন — জব, বিশ্ববিদ্যালয়, নার্সিং, এক্সাম ব্যাচ, লিখিত ব্যাচ, মডেল টেস্ট
(async () => {
  const [{ data, error }, M] = await Promise.all([allCourses(), me()]);
  const list = data || [];
  const mine = M ? (await sb.rpc("list_exams")).data || [] : [];
  const open = new Set(mine.map((x) => x.id));
  $("#wingCards").innerHTML = wingCards(error ? null : list);

  // প্রতিটি উইং-এর কোর্স
  [["job", "grid-job"], ["university", "grid-university"], ["nursing", "grid-nursing"]].forEach(([k, id]) => {
    const rows = list.filter((c) => inWing(c, k));
    $("#" + id).innerHTML = rows.length ? rows.map(card).join("") : empty(error ? "কোর্স লোড করা যায়নি।" : "এই উইং-এর কোর্স শীঘ্রই আসছে।", `<a class="btn sm" href="apply.html">ভর্তি আবেদন করুন</a>`);
  });

  // এক্সাম ব্যাচ: যেসব পরীক্ষা কোর্সভুক্ত (লিখিত + মকশনারি)
  const batchRows = [];
  list.forEach((c) => (c.o?.exams || []).forEach((x) => batchRows.push({ ...x, course: c.title, cid: c.id, wing: Object.keys(WINGS).find((k) => inWing(c, k)) || "" })));
  const examBatch = batchRows; // সব কোর্সভুক্ত পরীক্ষা ব্যাচ
  $("#grid-exambatch").innerHTML = examBatch.length ? examBatch.slice(0, 6).map((x) => {
    const w = WINGS[x.wing];
    return `<div class="mt-row ${x.wing}"><i>${w?.icon || "📝"}</i><span><b>${esc(x.title)}</b><small>${esc(x.course)}${x.starts_at ? " · " + day(x.starts_at) : ""}${x.questions ? " · " + bn(x.questions) + "টি প্রশ্ন" : ""}${x.duration_min ? " · " + bn(x.duration_min) + " মিনিট" : ""}</small></span>${open.has(x.id) ? `<a class="btn o sm" href="exam.html?id=${x.id}">পরীক্ষা দিন</a>` : x.cid ? `<a class="btn g sm" href="course.html?id=${x.cid}">🔒 ভর্তি হোন</a>` : `<a class="btn g sm" href="login.html">লগইন</a>`}</div>`;
  }).join("") : empty(error ? "লোড করা যায়নি।" : "এখনো কোনো পরীক্ষা ব্যাচ যোগ হয়নি।");

  // লিখিত ব্যাচ: যেসব কোর্সে লিখিত পরীক্ষা আছে
  const writtenList = list.filter((c) => c.o?.exams?.some((x) => x.kind === "written"));
  $("#grid-writtenbatch").innerHTML = writtenList.length ? writtenList.slice(0, 6).map((c) => {
    const w = c.o.exams.filter((x) => x.kind === "written")[0];
    return `<div class="mt-row university"><i>✍️</i><span><b>${esc(c.title)}</b><small>লিখিত পরীক্ষা · ${esc(w.title || "")}${open.has(w.id) ? "" : " · 🔒 ব্যাচের শিক্ষার্থীদের জন্য"}</small></span>${open.has(w.id) ? `<a class="btn o sm" href="exam.html?id=${w.id}">পরীক্ষা দিন</a>` : `<a class="btn g sm" href="course.html?id=${c.id}">কোর্সে ভর্তি হোন</a>`}</div>`;
  }).join("") : empty(error ? "লোড করা যায়নি।" : "এখনো কোনো লিখিত ব্যাচ যোগ হয়নি।");

  // মডেল টেস্ট: যেসব পরীক্ষা লিখিত নয়
  const mtRows = batchRows.filter((x) => x.kind !== "written");
  $("#grid-modeltest").innerHTML = mtRows.length ? mtRows.slice(0, 6).map((x) => {
    const w = WINGS[x.wing];
    return `<div class="mt-row ${x.wing}"><i>${w?.icon || "📝"}</i><span><b>${esc(x.title)}</b><small>${esc(x.course)}${x.questions ? " · " + bn(x.questions) + "টি প্রশ্ন" : ""}${x.duration_min ? " · " + bn(x.duration_min) + " মিনিট" : ""}</small></span>${open.has(x.id) ? `<a class="btn o sm" href="exam.html?id=${x.id}">পরীক্ষা দিন</a>` : x.cid ? `<a class="btn g sm" href="course.html?id=${x.cid}">🔒 ভর্তি হোন</a>` : `<a class="btn g sm" href="login.html">লগইন</a>`}</div>`;
  }).join("") : empty(error ? "লোড করা যায়নি।" : "এখনো কোনো মডেল টেস্ট যোগ হয়নি।");

  reveal();
})();
calendar($("#cal"));
