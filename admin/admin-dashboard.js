Admin.boot({ title: "Dashboard", crumbs: [["Dashboard"]], render: async (el, { profile }) => {
  const R = { "7d": "Last 7 Days", "30d": "Last 30 Days", "6m": "Last 6 Months", yr: "This Year" };
  let range = "30d", D = null; const charts = {};
  const first = (profile.full_name || "").split(" ")[0] || "Admin";
  el.innerHTML = `<div class="ph"><div><h1>Welcome back, ${esc(first)}!</h1><p class="mu">Here's what's happening at Polton's Academy today.</p></div><div class="pa"><span class="chip mu"><i class="fa-regular fa-calendar"></i> ${new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span><button class="btn" id="rf"><i class="fa-solid fa-rotate"></i> Refresh</button></div></div>
<div id="note"></div><div class="stats" id="stats"></div>
<div class="rh"><h2>Analytics</h2><div class="seg" id="seg">${Object.entries(R).map(([k, v]) => `<button data-r="${k}" class="${k === range ? "on" : ""}">${v}</button>`).join("")}</div></div>
<div class="g2"><div class="card"><h3>Student Registrations</h3><div class="cv"><canvas id="c1"></canvas><div class="ov" id="o1">No data in this period</div></div></div><div class="card"><h3>Revenue</h3><div class="cv"><canvas id="c2"></canvas><div class="ov" id="o2">No revenue in this period</div></div></div></div>
<div class="g2"><div class="card"><h3>Course Enrollments</h3><div class="cv"><canvas id="c3"></canvas><div class="ov" id="o3">No enrollments in this period</div></div></div><div class="card"><h3>Upcoming Schedule</h3><div id="sch"></div></div></div>
<div class="g3"><div class="card"><h3>Recent Activity</h3><ul class="act" id="act"></ul><p class="hint">Book orders will appear here when the Bookstore module launches.</p></div><div class="card"><h3>Quick Actions</h3><div class="qa">${QA.map((a) => a[2] ? `<a class="qb" href="${a[2]}"><i class="fa-solid fa-${a[1]}"></i>${a[0]}<small>${a[3]}</small></a>` : `<button class="qb" data-soon="${a[0]}"><i class="fa-solid fa-${a[1]}"></i>${a[0]}<small>${a[3]}</small></button>`).join("")}</div></div></div>`;

  function buckets() {
    const now = new Date(), b = [];
    if (range === "7d" || range === "30d") { const n = range === "7d" ? 7 : 30; for (let i = n - 1; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); b.push({ s: d, e: new Date(+d + 864e5), l: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) }); } }
    else { const cnt = range === "6m" ? 6 : now.getMonth() + 1, st = range === "6m" ? new Date(now.getFullYear(), now.getMonth() - 5, 1) : new Date(now.getFullYear(), 0, 1); for (let i = 0; i < cnt; i++) { const d = new Date(st.getFullYear(), st.getMonth() + i, 1); b.push({ s: d, e: new Date(d.getFullYear(), d.getMonth() + 1, 1), l: d.toLocaleDateString("en-GB", { month: "short", year: "2-digit" }) }); } }
    return b;
  }
  const inB = (r, b) => { const t = new Date(r.created_at); return t >= b.s && t < b.e; };
  const win = (rows, a, b, f = () => 1) => rows.filter((r) => { const d = (Date.now() - new Date(r.created_at)) / 864e5; return d >= a && d < b; }).reduce((s, r) => s + f(r), 0);
  const chg = (c, p) => p > 0 ? Math.round((c - p) / p * 100) : null;
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  function mk(id, ov, cfg, vals) {
    charts[id]?.destroy();
    const empty = !vals.some((v) => v > 0); $("#" + ov).classList.toggle("on", empty);
    if (empty) return;
    Chart.defaults.color = css("--mu"); Chart.defaults.borderColor = css("--ln");
    charts[id] = new Chart($("#" + id), cfg);
  }

  function draw() {
    const { pr, en, co, ad, no } = D, stu = pr.filter((r) => r.role === "student"), act = en.filter((r) => r.status === "active");
    const cm = Object.fromEntries(co.map((c) => [c.id, c.title]));
    const rev = act.reduce((s, r) => s + Number(r.amount || 0), 0), pend = ad.filter((r) => r.status === "pending").length;
    const cg1 = chg(win(stu, 0, 30), win(stu, 30, 60)), cg2 = chg(win(act, 0, 30, (r) => Number(r.amount)), win(act, 30, 60, (r) => Number(r.amount)));
    const actStu = new Set(act.map((r) => r.user_id)).size, actCo = co.filter((c) => c.status === "published").length;
    const card = (l, v, i, c, sub, bar) => `<div class="card st"><div class="ic ${c}"><i class="fa-solid fa-${i}"></i></div><div><p>${l}</p><b>${v}</b>${sub}${bar != null ? `<div class="bar"><i style="width:${bar}%"></i></div>` : ""}</div></div>`;
    const ch = (x) => x == null ? '<span class="chip mu">No prior data</span>' : `<span class="chip ${x < 0 ? "dn" : ""}"><i class="fa-solid fa-arrow-${x < 0 ? "down" : "up"}"></i>${Math.abs(x)}% vs prev. 30d</span>`;
    const pc = (a, b) => b ? Math.round(a / b * 100) : 0;
    $("#stats").innerHTML = card("Total Students", stu.length, "user-graduate", "", ch(cg1)) + card("Active Students", actStu, "user-check", "g", `<span class="chip mu">${pc(actStu, stu.length)}% of students</span>`, pc(actStu, stu.length)) +
      card("Total Courses", co.length, "book-open", "", '<span class="chip mu">All statuses</span>') + card("Active Courses", actCo, "circle-play", "g", `<span class="chip mu">${pc(actCo, co.length)}% published</span>`, pc(actCo, co.length)) +
      card("Total Admissions", ad.length, "inbox", "", '<span class="chip mu">All applications</span>') + card("Pending Applications", pend, "hourglass-half", "w", `<span class="chip ${pend ? "wn" : "mu"}">${pend ? "Needs review" : "All clear"}</span>`, pc(pend, ad.length)) +
      card("Total Book Orders", "—", "cart-shopping", "", '<span class="chip mu">No data yet</span>') + card("Total Revenue", money(rev), "coins", "g", ch(cg2));

    const B = buckets(), lab = B.map((b) => b.l), blue = css("--blue");
    const reg = B.map((b) => stu.filter((r) => inB(r, b)).length), rv = B.map((b) => act.filter((r) => inB(r, b)).reduce((s, r) => s + Number(r.amount || 0), 0));
    const ds = (d, l) => ({ labels: lab, datasets: [{ label: l, data: d, borderColor: blue, backgroundColor: blue + "22", fill: true, tension: .35, pointRadius: 2 }] });
    const base = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } };
    mk("c1", "o1", { type: "line", data: ds(reg, "Registrations"), options: base }, reg);
    mk("c2", "o2", { type: "bar", data: { labels: lab, datasets: [{ label: "Revenue", data: rv, backgroundColor: blue, borderRadius: 6 }] }, options: base }, rv);
    const from = B[0].s, per = {};
    en.filter((r) => new Date(r.created_at) >= from).forEach((r) => { per[r.course_id] = (per[r.course_id] || 0) + 1; });
    const top = Object.entries(per).sort((a, b) => b[1] - a[1]).slice(0, 6);
    mk("c3", "o3", { type: "bar", data: { labels: top.map((x) => cm[x[0]] || "Course"), datasets: [{ label: "Enrollments", data: top.map((x) => x[1]), backgroundColor: blue, borderRadius: 6 }] }, options: { ...base, indexAxis: "y" } }, top.map((x) => x[1]));

    const ev = [...stu.map((r) => ({ t: r.created_at, i: "user-plus", c: "", x: `<b>${esc(r.full_name || r.email || "A student")}</b> registered` })),
      ...en.map((r) => ({ t: r.created_at, i: r.amount > 0 ? "credit-card" : "graduation-cap", c: r.amount > 0 ? "w" : "g", x: r.amount > 0 ? `Payment <b>${money(r.amount)}</b> ${r.status === "pending" ? "awaiting verification" : "recorded"} for ${esc(cm[r.course_id] || "a course")}` : `New enrollment in <b>${esc(cm[r.course_id] || "a course")}</b>` })),
      ...ad.map((r) => ({ t: r.created_at, i: "file-lines", c: "", x: `Admission application from <b>${esc(r.full_name)}</b> (${r.status})` }))]
      .sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 8);
    $("#act").innerHTML = ev.length ? ev.map((e) => `<li><div class="ic ${e.c}"><i class="fa-solid fa-${e.i}"></i></div><div>${e.x}<br><small>${ago(e.t)}</small></div></li>`).join("") : '<li class="em" style="display:block"><i class="fa-regular fa-clock"></i>No activity yet</li>';
    $("#sch").innerHTML = `<div class="em" style="padding:18px"><i class="fa-regular fa-calendar"></i>No classes or exams scheduled yet.<br><small>The class and exam calendar arrives in a later phase.</small></div>` + (no.length ? `<h3 style="margin:8px 0 4px">Important Notices</h3>${no.map((n) => `<p style="padding:8px 0;border-top:1px solid var(--ln)">${esc(n.title)} <small class="mu">${ago(n.created_at)}</small></p>`).join("")}` : "");
  }

  async function load() {
    const ic = $("#rf i"); ic.classList.add("fa-spin");
    const rows = (t, c, f) => { const q = sb.from(t).select(c); return (f ? f(q) : q.limit(5000)); };
    const [pr, en, co, ad, no] = await Promise.all([rows("profiles", "id,full_name,email,role,created_at"), rows("enrollments", "id,user_id,course_id,status,amount,created_at"), rows("courses", "id,title,status"), rows("admissions", "id,full_name,status,created_at"), rows("notices", "title,created_at", (q) => q.eq("is_published", true).order("created_at", { ascending: false }).limit(3))]);
    const errs = [pr, en, co, ad, no].filter((r) => r.error).map((r) => r.error.message);
    $("#note").innerHTML = errs.length ? `<div class="err" style="margin:0 0 16px">Some data could not be loaded: ${esc(errs[0])}. Check that the SQL files were run in Supabase.</div>` : "";
    D = { pr: pr.data || [], en: en.data || [], co: co.data || [], ad: ad.data || [], no: no.data || [] };
    draw(); ic.classList.remove("fa-spin");
  }
  $("#seg").onclick = (e) => { const b = e.target.closest("[data-r]"); if (!b) return; range = b.dataset.r; $$("#seg button").forEach((x) => x.classList.toggle("on", x === b)); if (D) draw(); };
  $("#rf").onclick = load;
  await load();
} });
