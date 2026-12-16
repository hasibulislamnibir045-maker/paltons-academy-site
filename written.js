// লিখিত ব্যাচ: উইং অনুযায়ী কোর্স + লিখিত পরীক্ষা; পরীক্ষা দেওয়া/খাতা জমা হয় wexam.html-এ
(async () => {
  const k = WINGS[param("w")] ? param("w") : "";
  let data, error, M, open = new Set();
  try {
    const [r, m] = await Promise.all([allCourses(), me()]);
    data = r.data; error = r.error; M = m;
    if (M) open = new Set(((await sb.rpc("list_exams")).data || []).map((x) => x.id));
  } catch (e) { error = e; }
  if (error && !data) { $("#courseGrid").innerHTML = loadErr(); return; }
  const all = (data || []).filter((c) => c.o?.exams?.some((x) => x.kind === "written"));
  const cnt = { all: all.length }; Object.keys(WINGS).forEach((w) => (cnt[w] = all.filter((c) => inWing(c, w)).length));
  $("#wchips").innerHTML = wingChips(k, "written.html", cnt);
  const draw = () => {
    const s = $("#find").value.toLowerCase();
    const rows = all.filter((c) => (!k || inWing(c, k)) && `${c.title} ${c.short_description || ""}`.toLowerCase().includes(s));
    $("#courseGrid").innerHTML = rows.length ? rows.map((c) => {
      const links = c.o.exams.filter((x) => x.kind === "written").map((x) => open.has(x.id)
        ? `<a class="btn o sm" href="wexam.html?id=${x.id}">✍️ ${esc(x.title)}</a>`
        : `<span class="chip">🔒 ${esc(x.title)}</span>`).join("");
      const cta = !M ? `<a class="btn g sm" href="login.html?next=${encodeURIComponent("written.html")}">লগইন করুন</a>` : links ? "" : "";
      return `<div>${card(c)}<div class="wx">${links}${cta}</div></div>`;
    }).join("") : empty("এই উইংয়ে এখনো লিখিত ব্যাচ যোগ হয়নি।", '<a class="btn" href="courses.html">সব কোর্স দেখুন</a>');
    reveal();
  };
  $("#find").oninput = draw; draw();
})();
