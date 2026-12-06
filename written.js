(async () => {
  const [{ data, error }, M] = await Promise.all([allCourses(), me()]);
  const open = M ? new Set(((await sb.rpc("list_exams")).data || []).map((x) => x.id)) : new Set();
  const list = (data || []).filter((c) => c.o?.exams?.some((x) => x.kind === "written"));
  const draw = () => {
    const s = $("#find").value.toLowerCase(), rows = list.filter((c) => `${c.title} ${c.short_description}`.toLowerCase().includes(s));
    $("#courseGrid").innerHTML = rows.length ? rows.map((c) => {
      const w = c.o.exams.filter((x) => x.kind === "written");
      const links = w.map((x) => open.has(x.id) ? `<a class="btn o sm" href="exam.html?id=${x.id}">📝 ${esc(x.title)}</a>` : `<span class="chip">🔒 ${esc(x.title)}</span>`).join(" ");
      return `<div>${card(c)}<div class="row-btns" style="margin-top:8px">${links}</div></div>`;
    }).join("") : empty(error ? "কোর্স লোড করা যায়নি।" : "এখনো কোনো কোর্সে লিখিত পরীক্ষা যোগ হয়নি।", '<a class="btn" href="courses.html">সব কোর্স দেখুন</a>');
    reveal();
  };
  $("#find").oninput = draw; draw();
})();
