const TABS = [["home", "ওভারভিউ"], ["courses", "আমার কোর্স"], ["exams", "পরীক্ষা"], ["results", "ফলাফল"], ["profile", "প্রোফাইল"]];
let M, enrolls = [], exams = [], results = [];

const examRow = (x) => {
  const soon = x.starts_at && new Date(x.starts_at) > new Date(), over = x.ends_at && new Date(x.ends_at) < new Date();
  return `<a class="item" href="exam.html?id=${x.id}"><span>📝 ${esc(x.title)}<small>${esc(x.course || "ফ্রি পরীক্ষা")} · ${x.kind === "written" ? "লিখিত পরীক্ষা" : bn(x.questions) + "টি প্রশ্ন · " + bn(x.duration_min) + " মিনিট"}${soon ? " · শুরু " + day(x.starts_at) : ""}</small></span><span class="chip ${over ? "bad" : soon ? "wait" : "ok"}">${over ? "শেষ" : soon ? "আসছে" : x.used ? "দিয়েছেন" : "চলছে"}</span></a>`;
};
const resultRow = (r) => `<a class="item" href="exam.html?result=${r.id}"><span>${esc(r.title)}<small>${day(r.at)}</small></span><span class="chip ${r.passed ? "ok" : "bad"}">${bn(r.score)}/${bn(r.total)}</span></a>`;
const mine = (list) => list.length ? `<div class="grid">${list.map((e) => courseCard({ ...e.courses, id: e.course_id, short_description: "" }, `<span class="chip ${STATUS[e.status]?.[1]}">${STATUS[e.status]?.[0]}</span>`, `<span>${esc(e.courses?.duration || "")}</span><b>${e.status === "active" ? "ক্লাসে যান →" : "দেখুন"}</b>`)).join("")}</div>`
  : empty("এখনো কোনো কোর্সে যুক্ত হননি।", '<a class="btn" href="index.html#courses">কোর্স দেখুন</a>');

function header() {
  const p = M.profile, name = p.full_name || M.user.email;
  $("#who").innerHTML = `${url(p.avatar_url) ? `<img class="av" src="${esc(p.avatar_url)}" alt="">` : `<span class="av">${esc(name[0].toUpperCase())}</span>`}
<div style="flex:1;min-width:0"><h2>${esc(name)}</h2><small>${esc(M.user.email)}</small></div><div class="acts">${ADMIN.includes(p.role) ? '<a class="btn o sm" href="admin/dashboard.html">অ্যাডমিন</a>' : ""}<button class="btn g sm" id="out">লগআউট</button></div>`;
  $("#out").onclick = async () => { await sb.auth.signOut(); location.href = "login.html"; };
}

const PANES = {
  home() {
    const active = enrolls.filter((e) => e.status === "active"), avg = results.length ? Math.round(results.reduce((s, r) => s + Math.max(0, r.score) / r.total * 100, 0) / results.length) : 0;
    return `<div class="stats"><a class="stat" href="#courses">চালু কোর্স<b>${bn(active.length)}</b></a><a class="stat" href="#exams">পরীক্ষা<b>${bn(exams.length)}</b></a><a class="stat" href="#results">পরীক্ষা দিয়েছেন<b>${bn(results.length)}</b></a><a class="stat" href="#results">গড় নম্বর<b>${bn(avg)}%</b></a></div>
<h3>আমার কোর্স</h3>${mine(active)}${exams.length ? `<h3 style="margin-top:22px">সাম্প্রতিক পরীক্ষা</h3>${exams.slice(0, 4).map(examRow).join("")}` : ""}`;
  },
  courses: () => mine(enrolls),
  exams: () => exams.length ? exams.map(examRow).join("") : empty("আপনার জন্য এখন কোনো পরীক্ষা নেই।"),
  results: () => results.length ? results.map(resultRow).join("") : empty("এখনো কোনো পরীক্ষা দেননি।", '<a class="btn" href="#exams">পরীক্ষা দেখুন</a>'),
  profile() {
    const p = M.profile, f = (id, l, v, x = "") => `<div><label for="${id}">${l}</label><input id="${id}" value="${esc(v || "")}" ${x}></div>`;
    return `<form class="card" id="pf"><h3>আমার তথ্য</h3><div class="avup">${url(p.avatar_url) ? `<img class="av" src="${esc(p.avatar_url)}" alt="">` : `<span class="av">${esc((p.full_name || M.user.email)[0].toUpperCase())}</span>`}<div><label for="p_file">ছবি আপলোড (সর্বোচ্চ ৩MB)</label><input id="p_file" type="file" accept="image/*"></div></div><div class="fields">${f("p_name", "নাম *", p.full_name)}${f("p_phone", "মোবাইল নম্বর", p.phone, 'type="tel"')}${f("p_inst", "শিক্ষা প্রতিষ্ঠান", p.institution)}${f("p_guard", "অভিভাবকের মোবাইল", p.guardian_phone, 'type="tel"')}${f("p_addr", "ঠিকানা", p.address)}${f("p_av", "ছবির লিংক (https://...)", p.avatar_url, 'type="url"')}</div><button class="btn" style="margin-top:14px">সেভ করুন</button></form>
<form class="card qcard" id="wf"><h3>পাসওয়ার্ড বদলান</h3><div class="fields">${f("w1", "নতুন পাসওয়ার্ড", "", 'type="password" autocomplete="new-password"')}${f("w2", "আবার লিখুন", "", 'type="password" autocomplete="new-password"')}</div><button class="btn g" style="margin-top:14px">পাসওয়ার্ড আপডেট</button></form>`;
  },
};

function draw() {
  const k = PANES[location.hash.slice(1)] ? location.hash.slice(1) : "home";
  $("#tabs").innerHTML = TABS.map(([t, l]) => `<a class="pill ${t === k ? "on" : ""}" href="#${t}">${l}</a>`).join("");
  $("#pane").innerHTML = PANES[k]();
  if (k !== "profile") return;
  $("#pf").onsubmit = async (e) => {
    e.preventDefault();
    const v = (i) => $("#" + i).value.trim();
    const { error } = await sb.rpc("update_my_profile", { p_name: v("p_name"), p_phone: v("p_phone"), p_address: v("p_addr"), p_institution: v("p_inst"), p_guardian: v("p_guard"), p_avatar: v("p_av") });
    if (error) return toast(error.message, true);
    M = await me(); header(); toast("প্রোফাইল সেভ হয়েছে");
  };
  $("#p_file").onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (!/^image\//.test(file.type) || file.size > 3 * 1048576) return toast("৩MB-এর ছোট একটি ছবি দিন", true);
    const path = `avatars/${M.user.id}/${Date.now()}.${(file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")}`;
    toast("আপলোড হচ্ছে...");
    const up = await sb.storage.from("files").upload(path, file);
    if (up.error) return toast("ছবি আপলোড হয়নি: " + up.error.message, true);
    const link = sb.storage.from("files").getPublicUrl(path).data.publicUrl, p = M.profile;
    const { error } = await sb.rpc("update_my_profile", { p_name: p.full_name || "", p_phone: p.phone || "", p_address: p.address || "", p_institution: p.institution || "", p_guardian: p.guardian_phone || "", p_avatar: link });
    if (error) return toast(error.message, true);
    M = await me(); header(); draw(); toast("প্রোফাইল ছবি বদলেছে");
    const a = $("#authLink"); if (a) a.innerHTML = `<img src="${esc(link)}" alt="">`;
  };
  $("#wf").onsubmit = async (e) => {
    e.preventDefault();
    const a = $("#w1").value;
    if (a.length < 6 || a !== $("#w2").value) return toast("দুই ঘরে একই, কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন", true);
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) return toast(error.message, true);
    e.target.reset(); toast("পাসওয়ার্ড বদলেছে");
  };
}

(async () => {
  M = await me();
  if (!M) return toLogin();
  header();
  const [e, x, r] = await Promise.all([
    sb.from("enrollments").select("status,course_id,courses(title,duration,thumbnail_url,wings(name))").eq("user_id", M.user.id).order("created_at", { ascending: false }),
    sb.rpc("list_exams"), sb.rpc("my_results")]);
  enrolls = e.data || []; exams = x.data || []; results = r.data || [];
  if (e.error || x.error || r.error) toast("কিছু তথ্য লোড হয়নি: " + (e.error || x.error || r.error).message, true);
  draw(); addEventListener("hashchange", draw);
})();
