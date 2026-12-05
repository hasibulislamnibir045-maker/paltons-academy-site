const GD = {
  "Website Control": ["Control what visitors see on the public website without touching code.", ["Edit and reorder sections", "Show or hide content instantly", "Preview before publishing", "Change history"]],
  "Academic Management": ["Plan, deliver and measure learning across every course.", ["Course and class scheduling", "Question bank and exam builder", "Automatic evaluation and results", "Merit lists and performance reports"]],
  Admission: ["Review applications and turn applicants into enrolled students.", ["Application review workflow", "Approve, reject and notify", "Admission categories and deadlines", "Student account creation"]],
  "Job & Nursing Wing": ["Run the two preparation wings with their own categories and circulars.", ["Wing-specific courses and exams", "Job circular publishing", "Category management", "Wing-level reports"]],
  Bookstore: ["Sell Palton Sir's own books with orders, stock and delivery tracking.", ["Book catalogue and categories", "Order pipeline from new to delivered", "Stock updates and out-of-stock handling", "Sales reports"]],
  "People Management": ["Manage everyone who uses the academy platform.", ["Profiles and enrollment history", "Staff accounts and roles", "Fine-grained permissions", "Account status controls"]],
  Finance: ["Track course revenue, payments and dues in one place.", ["Course and book revenue split", "Payment verification history", "Income and expense charts", "Exportable reports"]],
  System: ["Platform configuration and health.", ["Audit trail of admin actions", "Notification channels", "Backup and status checks", "Security settings"]],
  Overview: ["Platform-wide visibility.", ["Unified activity feed", "Alert preferences", "Cross-module search", "Daily summaries"]],
};
// এই মডিউলগুলোর জন্য আগের কাজ-করা টুল (admin.html) আছে
const TOOL = { courses: "courses", instructors: "teachers", testimonials: "testimonials", notices: "notices", classes: "lessons", applications: "admissions", admissions: "admissions", payments: "payments", transactions: "payments", students: "enroll" };
const DEMO = [["Nursing Preparation", "Nursing Wing", "BSc Nursing Admission"], ["BCS Preliminary Batch", "Job Wing", "BCS"], ["Free Orientation", "Job Wing", "Starter"]];
const m = new URLSearchParams(location.search).get("m") || "";
let hit = null, grp = "Overview";
NAV.forEach(([g, items]) => items.forEach((i) => { if (i[1] === m) { hit = i; grp = g; } }));

if (m === "workspace") {
  Admin.boot({ title: "Course Workspace", crumbs: [["Course Management", "module.html?m=courses"], ["Nursing Preparation"], ["Course Workspace"]], render: (el) => {
    const T = [["Course Overview", "gauge", "Summary, status and key numbers for this course."], ["Students", "user-graduate", "Enrolled students, progress and access."], ["Modules", "layer-group", "Subjects and chapters that make up the course."], ["Classes", "video", "Recorded and live classes with notes."], ["Examination", "file-pen", "Exams attached to this course only."], ["Exam Calendar", "calendar-days", "Schedule of classes and exams for this course."], ["Results", "trophy", "Scores, leaderboards and merit lists."], ["Course Settings", "gear", "Price, visibility and enrollment rules."]];
    el.innerHTML = `<div class="ph"><div><h1>Nursing Preparation</h1><p class="mu">Course workspace preview. Each course will get its own dedicated workspace like this.</p></div><span class="chip wn">UI preview, not functional</span></div>
<div class="tabs" id="wt">${T.map((t, i) => `<button class="${i ? "" : "on"}" data-i="${i}">${t[0]}</button>`).join("")}</div><div class="card" id="wp"></div>`;
    const show = (i) => { const t = T[i]; $("#wp").innerHTML = `<div class="em"><i class="fa-solid fa-${t[1]}"></i><h2 style="color:var(--tx)">${t[0]}</h2><p>${t[2]}</p><p class="hint">This section is under development.</p></div>`; };
    show(0);
    $("#wt").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; $$("#wt button").forEach((x) => x.classList.toggle("on", x === b)); show(+b.dataset.i); };
  } });
} else if (!hit) {
  Admin.boot({ title: "Page not found", crumbs: [["Not found"]], render: (el) => { el.innerHTML = '<div class="card em"><i class="fa-solid fa-compass"></i><h2 style="color:var(--tx)">This page does not exist</h2><p><a class="btn p" href="dashboard.html" style="margin-top:14px">Back to dashboard</a></p></div>'; } });
} else {
  Admin.boot({ title: hit[0], crumbs: [[grp], [hit[0]]], render: (el) => {
    const [desc, feat] = GD[grp] || GD.Overview, tool = TOOL[m];
    const action = tool ? `<a class="btn p" href="../admin.html#${tool}"><i class="fa-solid fa-arrow-up-right-from-square"></i> Open live tool</a>` : '<button class="btn p" disabled title="Available in a later phase"><i class="fa-solid fa-plus"></i> Coming soon</button>';
    el.innerHTML = `<div class="ph"><div><h1><i class="fa-solid fa-${hit[2]}" style="color:var(--blue);margin-right:10px"></i>${esc(hit[0])}</h1><p class="mu">${desc}</p></div><div class="pa"><span class="chip ${tool ? "" : "wn"}">${tool ? "Live tool available" : "Under development"}</span>${action}</div></div>
<div class="stats" style="grid-template-columns:repeat(3,1fr)">${["Total records", "Active", "Updated this month"].map((l) => `<div class="card st"><div class="ic"><i class="fa-solid fa-chart-simple"></i></div><div><p>${l}</p><b>—</b><span class="chip mu">No data yet</span></div></div>`).join("")}</div>
<div class="card"><div class="fg"><div class="f"><label>Search</label><input disabled placeholder="Search is enabled when this module launches"></div><div class="f"><label>Filter</label><select disabled><option>All</option></select></div></div></div>
${m === "courses" ? `<div class="rh" style="margin-top:22px"><h2>Course listing preview</h2><span class="chip wn">Demo data</span></div><div class="cc">${DEMO.map((c) => `<div class="card"><div class="cth"><i class="fa-solid fa-book-open"></i></div><span class="chip mu">${c[1]}</span><h3 style="margin:8px 0 2px">${c[0]}</h3><p class="mu">${c[2]} | Instructor: demo</p><p class="mu" style="margin:6px 0 12px">Price: — | Enrolled: — | Status: Draft</p><a class="btn" href="module.html?m=workspace">Manage</a></div>`).join("")}</div>` : `<div class="card em" style="margin-top:16px"><i class="fa-regular fa-folder-open"></i><h2 style="color:var(--tx)">Nothing here yet</h2><p>${tool ? "Use the live tool above to manage this today." : "This module is planned for a later phase."}</p></div>`}
<div class="card" style="margin-top:16px"><h3>Planned features</h3><ul class="ft">${feat.map((f) => `<li><i class="fa-solid fa-circle-check"></i>${f}</li>`).join("")}</ul></div>`;
  } });
}
