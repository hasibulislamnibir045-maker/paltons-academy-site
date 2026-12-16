// এক্সাম ব্যাচ: তিন উইং-এর পরীক্ষা, কোর্স ধরে সাজানো। ভর্তি থাকলে "পরীক্ষা দিন", না থাকলে 🔒 + কোর্সে ভর্তির লিংক।
(async () => {
  const KEYS = Object.keys(WINGS);
  let tab = KEYS.includes(param("w")) ? param("w") : "";
  let META = {}, courses = [], open = new Map(), M = null, failed = false, timer = null;
  const now = () => Date.now();
  const state = (x) => {
    const s = x.starts_at ? new Date(x.starts_at).getTime() : null, e = x.ends_at ? new Date(x.ends_at).getTime() : null;
    if (e && now() > e) return "done";
    if (s && now() < s) return "soon";
    return "live";
  };
  const CH = { live: ["চলছে", "live"], soon: ["আসছে", "soon"], done: ["শেষ", "done"] };
  const when = (d) => d ? new Date(d).toLocaleString("bn-BD", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "যেকোনো সময়";
  const left = (d) => {
    let t = Math.max(0, Math.floor((new Date(d).getTime() - now()) / 1000));
    const dd = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    return (dd ? bn(dd) + " দিন " : "") + [h, m, s].map((n) => bn(String(n).padStart(2, "0"))).join(":");
  };

  async function load() {
    try {
      const [c, m, mt] = await Promise.all([allCourses(), me(), examMeta()]);
      META = mt; M = m; failed = !!c.error; courses = c.data || [];
      const mine = M ? (await sb.rpc("list_exams")).data || [] : [];
      open = new Map(mine.map((x) => [x.id, x]));
    } catch (e) { failed = true; }
    draw();
  }

  function batches() {
    const out = [];
    courses.forEach((c) => {
      const ex = (c.o?.exams || []).map((x) => ({ ...(open.get(x.id) || {}), ...x, ends_at: x.ends_at || META[x.id]?.ends_at, ok: open.has(x.id) })).filter((x) => !isModel(x, META));
      mine_extra(c, ex);
      for (let i = ex.length - 1; i >= 0; i--) if (isModel(ex[i], META)) ex.splice(i, 1);
      if (!ex.length) return;
      const wing = KEYS.find((k) => inWing(c, k)) || "";
      out.push({ c, wing, ex: ex.sort((a, b) => (a.starts_at ? new Date(a.starts_at) : 1e15) - (b.starts_at ? new Date(b.starts_at) : 1e15)) });
    });
    return out;
  }
  function mine_extra(c, ex) {
    // list_exams-এ থাকা কিন্তু public_overview-তে নেই এমন পরীক্ষাও যোগ করা
    open.forEach((x) => { if (x.course_id === c.id && !ex.some((e) => e.id === x.id)) ex.push({ ...x, ok: true }); });
  }

  function examRow(x, c) {
    const st = state(x), ch = CH[st];
    const meta = [x.kind === "written" ? "✍️ লিখিত" : "📝 MCQ", x.questions ? bn(x.questions) + "টি প্রশ্ন" : "", x.duration_min ? bn(x.duration_min) + " মিনিট" : "", x.full_marks ? "পূর্ণমান " + bn(x.full_marks) : ""].filter(Boolean).join(" · ");
    const href = x.kind === "written" ? "wexam.html" : "exam.html";
    const cta = x.ok
      ? (st === "done" ? `<a class="btn g sm" href="${href}?id=${x.id}">ফলাফল / দেখুন</a>` : st === "soon" ? `<span class="btn g sm dis">শুরুর অপেক্ষায়</span>` : `<a class="btn o sm" href="${href}?id=${x.id}">${x.kind === "written" ? "খাতা জমা দিন" : "পরীক্ষা দিন"}</a>`)
      : M ? `<a class="btn g sm" href="course.html?id=${c.id}">🔒 কোর্সে ভর্তি হন</a>` : `<a class="btn g sm" href="login.html?next=${encodeURIComponent("exambatch.html")}">🔒 লগইন করুন</a>`;
    return `<div class="eb-ex ${st}"><span class="eb-st ${ch[1]}">${ch[0]}</span><div class="eb-in"><b>${esc(x.title)}</b><small>🗓 ${when(x.starts_at)}${x.ends_at ? " → " + when(x.ends_at) : ""}</small><small>${meta}</small>${st === "soon" ? `<small class="cd" data-t="${esc(x.starts_at)}">⏳ ${left(x.starts_at)}</small>` : ""}</div>${cta}</div>`;
  }

  function draw() {
    const all = batches();
    const list = tab ? all.filter((b) => b.wing === tab) : all;
    // হিরোর পরের পরীক্ষা + কাউন্টডাউন
    const upcoming = all.flatMap((b) => b.ex.filter((x) => x.starts_at && state(x) === "soon").map((x) => ({ x, c: b.c, wing: b.wing }))).sort((a, b) => new Date(a.x.starts_at) - new Date(b.x.starts_at))[0];
    const runningN = all.reduce((n, b) => n + b.ex.filter((x) => state(x) === "live").length, 0), total = all.reduce((n, b) => n + b.ex.length, 0);
    $("#ebNext").innerHTML = `<div class="eb-stats"><span><b>${bn(total)}</b>মোট পরীক্ষা</span><span><b>${bn(runningN)}</b>এখন চলছে</span><span><b>${bn(all.length)}</b>এক্সাম ব্যাচ</span></div>` + (upcoming ? `<div class="eb-next"><small>পরের পরীক্ষা</small><b>${esc(upcoming.x.title)}</b><em>${esc(upcoming.c.title)}</em><div class="cdbig cd" data-t="${esc(upcoming.x.starts_at)}">${left(upcoming.x.starts_at)}</div></div>` : "");
    $("#ebTabs").innerHTML = [["", "সব উইং", "🗓️"], ...KEYS.map((k) => [k, WINGS[k].bn, WINGS[k].icon])].map(([k, l, i]) => `<button class="${k} ${k === tab ? "on" : ""}" data-w="${k}"><i>${i}</i>${l}<em>${bn(k ? all.filter((b) => b.wing === k).length : all.length)}</em></button>`).join("");
    const groups = (tab ? [tab] : KEYS).map((k) => {
      const rows = list.filter((b) => b.wing === k); if (!rows.length) return "";
      const W = WINGS[k];
      return `<section class="eb-wing ${k} rv"><div class="eb-wh"><span>${W.icon}</span><div><h2>${W.bn}</h2><small>${W.items.slice(0, 3).join(" · ")}</small></div><a href="wing.html?w=${k}">কোর্স →</a></div>
<div class="eb-batches">${rows.map((b) => `<article class="eb-b"><div class="ebh"><div><small>এক্সাম ব্যাচ</small><h3>${esc(b.c.title)}</h3></div><a class="btn g sm" href="course.html?id=${b.c.id}">কোর্স দেখুন</a></div>${b.ex.map((x) => examRow(x, b.c)).join("")}</article>`).join("")}</div></section>`;
    }).join("");
    const noWing = !tab ? list.filter((b) => !b.wing) : [];
    const extra = noWing.length ? `<section class="eb-wing other rv"><div class="eb-wh"><span>📝</span><div><h2>অন্যান্য</h2></div></div><div class="eb-batches">${noWing.map((b) => `<article class="eb-b"><div class="ebh"><div><small>এক্সাম ব্যাচ</small><h3>${esc(b.c.title)}</h3></div></div>${b.ex.map((x) => examRow(x, b.c)).join("")}</article>`).join("")}</div></section>` : "";
    $("#ebList").innerHTML = (groups + extra) || empty(failed ? "লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।" : "এখনো কোনো এক্সাম ব্যাচ যোগ হয়নি।", '<a class="btn sm" href="modeltest.html">মডেল টেস্ট দেখুন</a>');
    $("#ebList").insertAdjacentHTML("beforeend", `<div class="eb-links"><a href="modeltest.html">📝 সব মডেল টেস্ট</a><a href="written.html">✍️ লিখিত ব্যাচ</a><a href="courses.html">📚 সব কোর্স</a></div>`);
    reveal();
  }

  $("#ebTabs").onclick = (e) => { const b = e.target.closest("button"); if (b) { tab = b.dataset.w; draw(); } };
  // প্রতি সেকেন্ডে কাউন্টডাউন; পাতা বদলালে বন্ধ
  timer = setInterval(() => { $$(".cd").forEach((el) => { const t = left(el.dataset.t); el.textContent = el.classList.contains("cdbig") ? t : "⏳ " + t; }); }, 1000);
  (window.__leave = window.__leave || []).push(() => clearInterval(timer));
  live(["exams", "enrollments", "events"], load);
  load();
})();
