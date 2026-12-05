const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const money = (n) => "৳" + Number(n || 0).toLocaleString("en-IN");
const ago = (d) => { const s = (Date.now() - new Date(d)) / 1000; return s < 60 ? "just now" : s < 3600 ? Math.floor(s / 60) + "m ago" : s < 86400 ? Math.floor(s / 3600) + "h ago" : s < 2592000 ? Math.floor(s / 86400) + "d ago" : new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
const ADMIN_ROLES = ["admin", "super_admin"];

// [নাম, কী, আইকন, (ঐচ্ছিক) নির্দিষ্ট লিংক]
const NAV = [
  ["Overview", [["Dashboard", "dashboard", "gauge-high", "dashboard.html"], ["Activity Center", "activity", "bolt"], ["Notifications", "notifications", "bell"]]],
  ["Website Control", [["Homepage Management", "homepage", "house"], ["Hero Banners", "banners", "image"], ["Notices & Announcements", "notices", "bullhorn"], ["Teachers & Instructors", "instructors", "chalkboard-user"], ["Testimonials", "testimonials", "comments"], ["FAQ Management", "faq", "circle-question"], ["Website Settings", "website", "gear"]]],
  ["Academic Management", [["Course Management", "courses", "book-open"], ["Course Categories", "categories", "tags"], ["Class Management", "classes", "video"], ["Examination Management", "exams", "file-pen"], ["Exam Calendar", "calendar", "calendar-days"], ["Question Bank", "questions", "database"], ["Results Management", "results", "trophy"]]],
  ["Admission", [["Admission Overview", "admissions", "inbox"], ["Applications", "applications", "file-lines"], ["Approved Students", "approved", "user-check"], ["Admission Categories", "admcats", "list"]]],
  ["Job & Nursing Wing", [["Job Preparation", "job", "briefcase"], ["Nursing Preparation", "nursing", "user-nurse"], ["Job Circulars", "circulars", "newspaper"], ["Job Categories", "jobcats", "tags"]]],
  ["Bookstore", [["Products & Books", "books", "store"], ["Product Categories", "bookcats", "box"], ["Orders", "orders", "cart-shopping"], ["Customers", "customers", "users"], ["Inventory", "inventory", "warehouse"], ["Sales Reports", "salesreports", "chart-line"]]],
  ["People Management", [["Students", "students", "user-graduate"], ["Teachers", "teachers", "user-tie"], ["Staff & Admins", "staff", "user-shield"], ["User Permissions", "permissions", "key"]]],
  ["Finance", [["Revenue Overview", "revenue", "coins"], ["Transactions", "transactions", "receipt"], ["Payments", "payments", "credit-card"], ["Financial Reports", "finreports", "file-invoice-dollar"]]],
  ["System", [["General Settings", "settings", "sliders", "settings.html#general"], ["Notification Settings", "notifsettings", "bell", "settings.html#notifications"], ["Supabase Connection Status", "status", "server", "settings.html#status"], ["Activity Logs", "logs", "clock-rotate-left"]]],
];
const QA = [["Add New Course", "book-open", "../admin.html#courses", "Live tool"], ["Create Notice", "bullhorn", "../admin.html#notices", "Live tool"], ["View Applications", "file-lines", "../admin.html#admissions", "Live tool"], ["Manage Students", "user-graduate", "../admin.html#enroll", "Live tool"], ["Add New Book", "store", null, "Under development"], ["Create Examination", "file-pen", null, "Under development"]];
const EXTRA = [["My Account", "settings.html#profile", "user"], ["Preferences", "settings.html#preferences", "sliders"], ["Change Password", "settings.html#profile", "lock"], ["Course Workspace (preview)", "module.html?m=workspace", "layer-group"]];
const hrefOf = (i) => i[3] || "module.html?m=" + i[1];

function applyTheme() { const t = LS.get("adm_theme", "light"); document.documentElement.dataset.theme = t === "system" ? (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light") : t; }
applyTheme();
function toast(m, bad) { const t = document.createElement("div"); t.className = "tt" + (bad ? " bad" : ""); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }
function modal(title, html) {
  const o = document.createElement("div"); o.className = "mo";
  o.innerHTML = `<div class="mb" role="dialog" aria-modal="true"><h2>${esc(title)}</h2>${html}<button class="btn p" data-x>Close</button></div>`;
  o.onclick = (e) => { if (e.target === o || e.target.closest("[data-x]")) o.remove(); };
  document.body.appendChild(o);
}
const soon = (t) => modal(t, '<p class="mu">This feature is under development and will be available in a later phase.</p>');

async function guard(soft) {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { if (!soft) location.replace("index.html"); return null; }
  const { data: p } = await sb.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
  if (!p || !ADMIN_ROLES.includes(p.role)) { if (!soft) { await sb.auth.signOut(); location.replace("index.html?denied=1"); } return null; }
  return { user: session.user, profile: p };
}

function curKey() {
  const f = location.pathname.split("/").pop(), h = location.hash.slice(1);
  if (f === "dashboard.html") return "dashboard";
  if (f === "settings.html") return { notifications: "notifsettings", status: "status" }[h] || "settings";
  const m = new URLSearchParams(location.search).get("m");
  return m === "workspace" ? "courses" : m;
}
function markActive() { const k = curKey(); $$(".it").forEach((a) => a.classList.toggle("on", a.dataset.k === k)); }

function shell(crumbs) {
  const p = Admin.ctx.profile, nm = p.full_name || p.email || "Admin", k = curKey();
  const bc = crumbs.map((c) => c[1] ? `<a href="${c[1]}">${esc(c[0])}</a>` : `<span>${esc(c[0])}</span>`).join('<i class="fa-solid fa-chevron-right"></i>');
  const groups = NAV.map(([g, items], gi) => {
    const shut = LS.get("adm_g" + gi, "1") === "0" && !items.some((i) => i[1] === k);
    return `<div class="g${shut ? " shut" : ""}" data-g="${gi}"><button class="g-h" type="button"><span class="gt">${String(gi + 1).padStart(2, "0")} &nbsp;${g}</span><i class="fa-solid fa-chevron-down"></i></button><div class="g-b">${items.map((i) => `<a class="it" href="${hrefOf(i)}" data-k="${i[1]}" title="${esc(i[0])}"><i class="fa-solid fa-${i[2]}"></i><span class="lbl">${esc(i[0])}</span></a>`).join("")}</div></div>`;
  }).join("");
  const qa = QA.map((a) => a[2] ? `<a href="${a[2]}"><i class="fa-solid fa-${a[1]}"></i>${a[0]}</a>` : `<button class="ddi" data-soon="${a[0]}"><i class="fa-solid fa-${a[1]}"></i>${a[0]} <span class="chip wn" style="margin-left:auto">Soon</span></button>`).join("");
  $("#root").innerHTML = `<div class="app${LS.get("adm_side", "open") === "col" ? " col" : ""}" id="app">
<aside class="sb" id="sb"><div class="sbh"><span class="lg">P</span><div class="lbl"><b>Polton's Academy</b><small>Admin Panel</small></div></div><nav class="sbn" aria-label="Main">${groups}</nav><div class="sbf lbl"><a href="../index.html" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> View website</a></div></aside>
<div class="scrim" id="scrim"></div>
<div class="main"><header class="top"><button class="ib" id="tg" aria-label="Toggle sidebar"><i class="fa-solid fa-bars"></i></button><nav class="bc" aria-label="Breadcrumb">${bc}</nav>
<div class="sr"><i class="fa-solid fa-magnifying-glass"></i><input id="q" placeholder="Search pages and settings" autocomplete="off" aria-label="Search"><div class="dd" id="qr"></div></div>
<div class="tr"><div class="dw"><button class="ib" data-dd="nd" aria-label="Notifications"><i class="fa-regular fa-bell"></i><span class="bd" id="bd" hidden></span></button><div class="dd" id="nd"><div class="dh"><b>Notifications</b></div><div id="nl" class="mu" style="padding:12px">Loading...</div></div></div>
<div class="dw"><button class="ib" data-dd="qd" aria-label="Quick actions"><i class="fa-solid fa-plus"></i></button><div class="dd" id="qd"><div class="dh"><b>Quick actions</b></div>${qa}</div></div>
<div class="dw"><button class="pf" data-dd="pd" aria-label="Profile menu"><span class="av">${esc((nm[0] || "A").toUpperCase())}</span><span class="pn"><b>${esc(nm)}</b><small>${esc(p.role.replace("_", " "))}</small></span><i class="fa-solid fa-chevron-down"></i></button>
<div class="dd" id="pd"><div class="dh"><b>${esc(nm)}</b><small>${esc(p.email || Admin.ctx.user.email)}</small></div><a href="settings.html#profile"><i class="fa-regular fa-user"></i>Profile Information</a><a href="settings.html#profile"><i class="fa-solid fa-id-card"></i>My Account</a><a href="settings.html#preferences"><i class="fa-solid fa-sliders"></i>Preferences</a><a href="settings.html#profile"><i class="fa-solid fa-shield-halved"></i>Security</a><button class="ddi" data-logout><i class="fa-solid fa-right-from-bracket"></i>Logout</button></div></div></div></header>
<main class="content" id="content"></main></div></div>`;
  const idx = NAV.flatMap(([g, it]) => it.map((i) => [i[0], hrefOf(i), i[2], g])).concat(EXTRA.map((e) => [e[0], e[1], e[2], "Shortcut"]));
  $("#q").oninput = (e) => {
    const v = e.target.value.trim().toLowerCase(), r = $("#qr");
    if (!v) { r.classList.remove("on"); return; }
    const hit = idx.filter((x) => x[0].toLowerCase().includes(v) || x[3].toLowerCase().includes(v)).slice(0, 8);
    r.innerHTML = hit.length ? hit.map((x) => `<a href="${x[1]}"><i class="fa-solid fa-${x[2]}"></i><span>${esc(x[0])}<br><small class="mu">${esc(x[3])}</small></span></a>`).join("") : '<div class="em" style="padding:18px">No matching pages</div>';
    r.classList.add("on");
  };
  $("#q").onkeydown = (e) => { if (e.key === "Enter") { const a = $("#qr a"); if (a) location.href = a.href; } if (e.key === "Escape") $("#qr").classList.remove("on"); };
  loadNotifs();
}

async function loadNotifs() {
  const [a, b] = await Promise.all([sb.from("enrollments").select("id", { count: "exact", head: true }).eq("status", "pending"), sb.from("admissions").select("id", { count: "exact", head: true }).eq("status", "pending")]);
  const it = [];
  if (a.count) it.push([`${a.count} payment${a.count > 1 ? "s" : ""} awaiting verification`, "../admin.html#payments", "credit-card"]);
  if (b.count) it.push([`${b.count} admission application${b.count > 1 ? "s" : ""} pending`, "../admin.html#admissions", "file-lines"]);
  $("#nl").outerHTML = it.length ? it.map((x) => `<a href="${x[1]}"><i class="fa-solid fa-${x[2]}"></i>${x[0]}</a>`).join("") : '<div class="em" style="padding:22px"><i class="fa-regular fa-bell-slash"></i>You are all caught up</div>';
  const n = it.reduce((s, x) => s + parseInt(x[0]), 0), bd = $("#bd");
  if (n) { bd.textContent = n; bd.hidden = false; }
}

const Admin = {
  ctx: null, bound: false,
  async boot({ title, crumbs, render }) {
    const ctx = await guard(); if (!ctx) return;
    Admin.ctx = ctx; document.title = title + " | Polton's Academy Admin";
    shell(crumbs); Admin.bind();
    await render($("#content"), ctx);
  },
  bind() {
    if (Admin.bound) return; Admin.bound = true;
    window.addEventListener("hashchange", markActive);
    document.addEventListener("click", async (e) => {
      const t = e.target, dd = t.closest("[data-dd]");
      $$(".dd.on").forEach((d) => { if (!dd || d.id !== dd.dataset.dd) if (!t.closest(".sr")) d.classList.remove("on"); });
      if (dd) { $("#" + dd.dataset.dd).classList.toggle("on"); return; }
      if (t.closest("#tg")) { const a = $("#app"); if (innerWidth <= 1024) a.classList.toggle("open"); else { a.classList.toggle("col"); LS.set("adm_side", a.classList.contains("col") ? "col" : "open"); } return; }
      if (t.closest("#scrim") || (t.closest(".it") && innerWidth <= 1024)) $("#app").classList.remove("open");
      const gh = t.closest(".g-h"); if (gh) { const g = gh.parentElement; g.classList.toggle("shut"); LS.set("adm_g" + g.dataset.g, g.classList.contains("shut") ? "0" : "1"); return; }
      const so = t.closest("[data-soon]"); if (so) { $$(".dd.on").forEach((d) => d.classList.remove("on")); soon(so.dataset.soon); return; }
      if (t.closest("[data-logout]")) { await sb.auth.signOut(); location.replace("index.html"); }
    });
  },
};
