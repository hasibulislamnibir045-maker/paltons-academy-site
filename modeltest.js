(async () => {
  const [{ data, error }, M] = await Promise.all([allCourses(), me()]);
  const mine = M ? (await sb.rpc("list_exams")).data || [] : [];
  const open = new Set(mine.map((x) => x.id));
  const rows = [];
  (data || []).forEach((c) => (c.o?.exams || []).filter((x) => x.kind !== "written").forEach((x) => rows.push({ ...x, course: c.title, cid: c.id, wing: Object.keys(WINGS).find((k) => inWing(c, k)) || "" })));
  mine.filter((x) => x.kind !== "written" && !rows.some((r) => r.id === x.id)).forEach((x) => rows.push({ ...x, course: x.course || "ফ্রি পরীক্ষা", wing: "" }));
  let k = "";
  const draw = () => {
    const list = rows.filter((r) => !k || r.wing === k);
    $("#filters").innerHTML = [["", "সবগুলো"], ...Object.entries(WINGS).map(([x, w]) => [x, w.bn])].map(([v, l]) => `<button class="pill ${v === k ? "on" : ""}" data-w="${v}">${l}</button>`).join("");
    $("#list").innerHTML = list.length ? `<div class="mtgrid">${list.map((x) => {
      const ok = open.has(x.id), w = WINGS[x.wing];
      return `<div class="mt-row ${x.wing}"><i>${w?.icon || "📝"}</i><span><b>${esc(x.title)}</b><small>${esc(x.course)}${x.starts_at ? " · " + day(x.starts_at) : ""}${x.questions ? " · " + bn(x.questions) + "টি প্রশ্ন" : ""}${x.duration_min ? " · " + bn(x.duration_min) + " মিনিট" : ""}</small></span>
${ok ? `<a class="btn o sm" href="exam.html?id=${x.id}">পরীক্ষা দিন</a>` : x.cid ? `<a class="btn g sm" href="course.html?id=${x.cid}">🔒 কোর্সে ভর্তি হোন</a>` : `<a class="btn g sm" href="login.html?next=${encodeURIComponent("modeltest.html")}">লগইন</a>`}</div>`;
    }).join("")}</div>` : empty(error ? "লোড করা যায়নি।" : "এখনো কোনো মডেল টেস্ট যোগ হয়নি।");
  };
  $("#filters").onclick = (e) => { const b = e.target.closest("button"); if (b) { k = b.dataset.w; draw(); } };
  draw(); reveal();
})();
