// পাতা রিলোড ছাড়া বদলানো: শুধু হেডার ও ফুটারের মাঝের অংশ পাল্টায়।
// exam.html ও অ্যাডমিন প্যানেল আগের মতোই আলাদা করে লোড হয় (টাইমার ও আলাদা লেআউটের জন্য)।
(function router() {
  const PAGES = {
    "index.html": ["site.js", "home.js"], "wing.html": ["site.js", "wing.js"], "courses.html": ["site.js", "courses.js"], "written.html": ["site.js", "written.js"], "modeltest.html": ["site.js", "modeltest.js"], "qbank.html": ["site.js", "qbank.js"], "qpaper.html": ["site.js", "qpaper.js"],
    "course.html": ["course.js"], "dashboard.html": ["dashboard.js"], "apply.html": ["apply.js"], "login.html": ["login.js"], "exambatch.html": ["site.js", "exambatch.js"],
  };
  const LIVE = ["index.html", "wing.html", "courses.html", "course.html", "dashboard.html", "exambatch.html"]; // ট্যাবে ফিরলে নিজে আপডেট হয়
  const base = new URL(".", location.href).pathname;
  const pageOf = (u) => (u.pathname.startsWith(base) ? u.pathname.slice(base.length) || "index.html" : "");
  const key = (u) => pageOf(u) + u.search;
  const cache = {};
  const text = (f) => cache[f] || (cache[f] = fetch(base + f, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(f); return r.text(); }).catch((e) => { delete cache[f]; throw e; }));
  const header = $("#hdr"), footer = $("footer#contact");
  let current = key(new URL(location.href)), view, listeners = [], turn = 0, hiddenAt = 0;

  // প্রথম পাতার কনটেন্ট একটা মোড়কে রাখা
  view = document.createElement("div"); view.id = "view";
  while (header.nextSibling && header.nextSibling !== footer && header.nextSibling.nodeName !== "SCRIPT") view.appendChild(header.nextSibling);
  header.after(view);

  function sharedScript() {
    if (typeof WINGS !== "undefined") return Promise.resolve();
    return new Promise((ok, no) => { const s = document.createElement("script"); s.src = base + "site.js"; s.onload = ok; s.onerror = () => { s.remove(); no(new Error("site.js")); }; document.body.appendChild(s); });
  }
  // পাতার স্ক্রিপ্ট নিজের অংশের ভেতরেই কাজ করে, তাই অন্য পাতায় চলে গেলে দেরিতে আসা তথ্য নতুন পাতা নষ্ট করে না
  async function run(page, root, mine) {
    const files = PAGES[page];
    if (files.includes("site.js")) await sharedScript();
    const code = await text(files[files.length - 1]);
    if (mine !== turn) return;
    const q = (s, r = root) => r.querySelector(s), qa = (s, r = root) => [...r.querySelectorAll(s)];
    const on = (type, fn, opt) => { listeners.push([type, fn, opt]); addEventListener(type, fn, opt); };
    const login = () => { if (mine === turn) go(new URL("login.html?next=" + encodeURIComponent(page + location.search + location.hash), location.href), "replace"); };
    new Function("$", "$$", "addEventListener", "toLogin", code + "\n//# sourceURL=" + files[files.length - 1])(q, qa, on, login);
  }
  const stop = () => { (window.__leave || []).splice(0).forEach((f) => f()); listeners.forEach(([t, f, o]) => removeEventListener(t, f, o)); listeners = []; };

  // পাতার নিজস্ব CSS (home.css বাদে) যেটা এখনো লোড হয়নি, সেটা এখানে যোগ হয় এবং পরে থেকে যায়
  function extraStyles(doc) {
    const wanted = [...doc.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute("href")).filter((h) => h && !/^(https?:)?\/\//.test(h) && !/(^|\/)(app|home)\.css$/.test(h));
    return Promise.all(wanted.filter((h) => !document.querySelector(`link[rel="stylesheet"][href="${h}"]`)).map((h) => new Promise((ok) => {
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = base + h; l.onload = l.onerror = ok; document.head.appendChild(l);
    })));
  }
  function style(doc) {
    const need = !!doc.querySelector('link[href="home.css"]');
    let link = $('link[href$="home.css"]');
    const extra = extraStyles(doc);
    if (link) { link.disabled = !need; return extra; }
    if (!need) return extra;
    link = document.createElement("link"); link.rel = "stylesheet"; link.href = base + "home.css";
    return Promise.all([extra, new Promise((ok) => { link.onload = link.onerror = ok; document.head.appendChild(link); })]);
  }
  function build(doc) {
    const box = document.createElement("div"); box.id = "view";
    let n = doc.querySelector("#hdr").nextSibling;
    while (n && n.nodeName !== "SCRIPT" && n.nodeName !== "FOOTER") { box.appendChild(document.importNode(n, true)); n = n.nextSibling; }
    return box;
  }

  function jump(u, y) {
    const el = u.hash && document.getElementById(u.hash.slice(1));
    if (el) holdAnchor(el); else scrollTo({ top: y || 0, behavior: "instant" });
  }
  async function go(u, how, y) {
    const mine = ++turn, page = pageOf(u);
    try {
      const doc = new DOMParser().parseFromString(await text(page), "text/html");
      await style(doc);
      if (mine !== turn) return;
      if (how === "push") { history.replaceState({ y: scrollY }, ""); history.pushState(null, "", u); }
      if (how === "replace") history.replaceState(null, "", u);
      current = key(u); stop();
      const next = build(doc); view.replaceWith(next); view = next;
      document.title = doc.title;
      footer.hidden = !doc.querySelector("footer#contact");
      markMenu(); jump(u, y);
      await run(page, view, mine);
      if (mine === turn) watch(page);
      if (y && mine === turn) restore(y);
    } catch (e) {
      console.error(e);
      if (mine === turn) location.assign(u.href); // কিছু আটকে গেলে সাধারণভাবে পাতা খোলা
    }
  }
  // পেছনে গেলে আগের স্ক্রল জায়গা, তথ্য আসা পর্যন্ত অপেক্ষা করে
  function restore(y) {
    const stopAt = Date.now() + 2500;
    const tick = () => { scrollTo({ top: y, behavior: "instant" }); if (Math.abs(scrollY - y) > 2 && Date.now() < stopAt) setTimeout(tick, 100); };
    tick();
  }

  addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target || a.hasAttribute("download")) return;
    const u = new URL(a.href);
    if (u.origin !== location.origin || !PAGES[pageOf(u)]) return;
    e.preventDefault();
    if (e.detail && a.closest("#nav")) a.blur(); // ক্লিকের পর ড্রপডাউন খোলা থেকে না যায়
    if (key(u) !== current) return go(u, "push");
    const old = location.href;
    if (u.href !== old) history.pushState(null, "", u);
    if (u.hash !== new URL(old).hash) dispatchEvent(new HashChangeEvent("hashchange", { oldURL: old, newURL: u.href }));
    const el = u.hash && document.getElementById(u.hash.slice(1));
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else if (!u.hash) scrollTo({ top: 0, behavior: "smooth" });
    markMenu();
  });
  history.scrollRestoration = "manual";
  addEventListener("popstate", (e) => {
    const u = new URL(location.href);
    if (key(u) !== current && PAGES[pageOf(u)]) go(u, "", e.state?.y);
    else markMenu();
  });
  addEventListener("pagehide", () => history.replaceState({ y: scrollY }, ""));

  // অন্য অ্যাপ/ট্যাব থেকে ফিরলে রিলোড ছাড়াই নতুন তথ্য: আড়ালে তৈরি করে একবারে বদলানো
  async function refresh() {
    const u = new URL(location.href), page = pageOf(u), mine = turn;
    // ভিডিও চলছে বা ফর্মে লিখছেন এমন হলে হাত দেওয়া হয় না
    if (!LIVE.includes(page) || view.querySelector("iframe, form") || view.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if ([...view.querySelectorAll("input, textarea")].some((i) => i.value)) return;
    const doc = new DOMParser().parseFromString(await text(page), "text/html");
    if (mine !== turn) return;
    const next = build(doc), old = listeners; listeners = [];
    let last = Date.now();
    const watch = new MutationObserver(() => { last = Date.now(); });
    watch.observe(next, { childList: true, subtree: true });
    await run(page, next, mine);
    const start = Date.now();
    while (Date.now() - last < 900 && Date.now() - start < 8000) await new Promise((r) => setTimeout(r, 150));
    watch.disconnect();
    const fresh = listeners;
    if (mine !== turn) { fresh.forEach(([t, f, o]) => removeEventListener(t, f, o)); return; }
    old.forEach(([t, f, o]) => removeEventListener(t, f, o));
    const y = scrollY;
    view.replaceWith(next); view = next;
    if (typeof reveal === "function") reveal();
    $$(".rv", view).forEach((el) => el.classList.add("in"));
    scrollTo({ top: y, behavior: "instant" });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 15000) refresh().catch((e) => console.error(e));
  });

  const watch = (page) => { if (LIVE.includes(page)) live(["courses", "events", "event_links", "exams", "enrollments", "lessons"], () => refresh().catch((e) => console.error(e))); };
  // প্রথম খোলা: ব্রাউজারের জমানো পুরোনো HTML না দেখিয়ে আগে সবচেয়ে নতুন HTML বসানো, তারপর তথ্য আসার পর পাতা দেখানো
  const first = pageOf(new URL(location.href)) || "index.html";
  const unveil = () => { clearTimeout(window.__bootT); document.documentElement.classList.remove("boot"); };
  (async () => {
    const mine = turn;
    try {
      if (PAGES[first]) {
        const doc = new DOMParser().parseFromString(await text(first), "text/html");
        await style(doc);
        if (mine === turn) { const fresh = build(doc); view.replaceWith(fresh); view = fresh; document.title = doc.title; footer.hidden = !doc.querySelector("footer#contact"); markMenu(); if (location.hash) jump(new URL(location.href), 0); }
      }
    } catch (e) { console.error(e); }
    let last = Date.now(); const mo = new MutationObserver(() => { last = Date.now(); }); mo.observe(view, { childList: true, subtree: true });
    try { await run(first, view, mine); watch(first); }
    catch (e) { console.error(e); toast("পাতা পুরো লোড হয়নি, আবার চেষ্টা করুন", true); }
    const start = Date.now();
    while (Date.now() - last < 350 && Date.now() - start < 2500) await new Promise((r) => setTimeout(r, 100));
    mo.disconnect(); unveil();
  })();
})();
