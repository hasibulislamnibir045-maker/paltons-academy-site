// বইয়ের দোকান: হোম/তালিকা, বিস্তারিত, কার্ট, চেকআউট, উইশলিস্ট, অর্ডার ট্র্যাক
const CART = "pa_cart", WISH = "pa_wish", RECENT = "pa_recent", CUST = "pa_cust", ORD = "pa_orders", LAY = "pa_lay", app = $("#app");
const ls = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const lset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ব্যক্তিগত মোড */ } };
const cart = () => ls(CART, []);
const wish = () => ls(WISH, []);
const badge = () => {
  const n = bn(cart().reduce((a, x) => a + x.qty, 0)), w = wish().length;
  ["#cc", "#mcc"].forEach((s) => { if ($(s)) $(s).textContent = n; });
  ["#wc", "#mwc"].forEach((s) => { if ($(s)) { $(s).textContent = bn(w); $(s).hidden = !w; } });
};
const saveCart = (c) => { lset(CART, c); badge(); };
const price = (b) => (b.discount_price != null && +b.discount_price < +b.price ? +b.discount_price : +b.price);
const off = (b) => (price(b) < +b.price ? Math.round((1 - price(b) / +b.price) * 100) : 0);
const stock = (b) => (b.stock > 0 ? `<span class="st in">স্টকে আছে${b.stock < 6 ? " (মাত্র " + bn(b.stock) + "টি)" : ""}</span>` : '<span class="st out">স্টক শেষ</span>');
const cover = (b) => (url(b.cover_url) ? `<img src="${esc(b.cover_url)}" alt="${esc(b.title)}" loading="lazy">` : esc((b.title || "?")[0]));
const say = (m) => { const t = document.createElement("div"); t.className = "tt"; t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2200); };
const heart = (id) => `<button class="hrt ${wish().includes(id) ? "on" : ""}" data-wish="${id}" aria-label="উইশলিস্ট">${wish().includes(id) ? "♥" : "♡"}</button>`;
const card = (b) => `<div class="bc ${b.stock > 0 ? "" : "so"}"><a class="bl" href="book.html?id=${b.id}"><div class="bgs">${off(b) ? `<span class="tg">${bn(off(b))}% ছাড়</span>` : ""}${b.is_new ? '<span class="nw">নতুন</span>' : ""}${b.is_best ? '<span class="bs">বেস্ট সেলার</span>' : ""}</div><div class="cv">${cover(b)}${b.stock > 0 ? "" : '<span class="sold">স্টক শেষ</span>'}</div><div class="bd"><b class="tt2">${esc(b.title)}</b><small>${esc(b.author || "")}</small><div class="pr"><b>৳${bn(price(b))}</b>${off(b) ? `<s>৳${bn(b.price)}</s>` : ""}</div>${b.stock > 0 && b.stock < 6 ? `<span class="st low">মাত্র ${bn(b.stock)}টি আছে</span>` : ""}<p class="ds">${esc((b.description || "").slice(0, 160))}</p></div></a>${heart(b.id)}${b.stock > 0 ? `<button class="btn ac" data-add="${b.id}">🛒 কার্টে নিন</button>` : '<button class="btn ac" disabled>স্টক শেষ</button>'}</div>`;
const grid = (l, cls = "") => (l.length ? `<div class="bg ${cls}">${l.map(card).join("")}</div>` : '<p class="empty">এই অংশে কোনো বই নেই।</p>');
const shelf = (t, l, more, id, cls = "") => (l.length ? `<section class="shelf ${cls}" ${id ? `id="${id}"` : ""}><h2 class="sec">${t}${more ? `<a href="${more}">সব দেখুন →</a>` : ""}</h2><div class="rail">${l.slice(0, 14).map(card).join("")}</div></section>` : "");
const add = (b, qty) => { const c = cart(), x = c.find((i) => i.id === b.id); if (x) x.qty = Math.min(b.stock, x.qty + qty); else c.push({ id: b.id, qty: Math.min(b.stock, qty) }); saveCart(c); };
let CACHE = [], BP = null, CATS = [];
const cats0 = () => sb.from("book_categories").select("*").order("sort_order").then((r) => (CATS = r.data || []), () => []);
async function books() { const { data, error } = await sb.from("books").select("*").eq("is_published", true).order("sort_order").order("created_at", { ascending: false }); if (error) throw error; return data || []; }
const ensure = () => BP || (BP = books().then((l) => (CACHE = l), () => CACHE));
const recent = () => ls(RECENT, []).map((id) => CACHE.find((b) => b.id === id)).filter(Boolean);
const FREE = (S) => (/^\d+$/.test(S.free_delivery_min || "") && +S.free_delivery_min > 0 ? +S.free_delivery_min : 0);
const shipOf = (S) => (/^\d+$/.test(S.book_delivery_charge || "") ? +S.book_delivery_charge : 60);
const free = (sub, S) => `${FREE(S) ? (sub >= FREE(S) ? '<div class="fp ok">🎉 আপনি ফ্রি ডেলিভারি পাচ্ছেন!</div>' : `<div class="fp"><span>আর <b>৳${bn(FREE(S) - sub)}</b> এর বই কিনলে <b>ফ্রি ডেলিভারি</b></span><i><u style="width:${Math.min(100, Math.round((sub / FREE(S)) * 100))}%"></u></i></div>`) : ""}`;

// ---------- হেডার, মেগা-মেনু, মোবাইল বটম বার ----------
(function chrome() {
  const h = $(".sh"); if (!h) return;
  const pg = document.body.dataset.page, v = param("view");
  h.innerHTML = `<div class="w"><a class="logo" href="books.html"><i>📚</i><span>বইঘর<small>পল্টন স্যারের বই</small></span></a><form id="sf" action="books.html" autocomplete="off"><input name="q" placeholder="বই বা লেখকের নাম খুঁজুন..." aria-label="খুঁজুন"><button aria-label="খুঁজুন">🔍</button><div id="sg" class="sg" hidden></div></form><nav><a class="hm" href="index.html">🎓 একাডেমি</a><a class="hl" href="books.html?view=track">📦 <span>অর্ডার ট্র্যাক</span></a><a class="hl" href="books.html?view=wish" aria-label="উইশলিস্ট">♡ <span>উইশলিস্ট</span><em id="wc" hidden>০</em></a><a class="cartb" href="cart.html" id="cartb">🛒 <span>কার্ট</span> <em id="cc">০</em></a></nav></div><div class="cb"><div class="w" id="catbar"></div></div><div id="mega" class="mega" hidden></div>`;
  const mb = document.createElement("nav"); mb.className = "mb";
  mb.innerHTML = `<a href="books.html" class="${pg === "home" && !v && !location.search ? "on" : ""}"><b>🏠</b><span>হোম</span></a><a href="#" data-mega><b>☰</b><span>ক্যাটাগরি</span></a><a href="books.html?view=wish" class="${v === "wish" ? "on" : ""}"><b>♡<em id="mwc" hidden>০</em></b><span>উইশলিস্ট</span></a><a href="cart.html" class="${pg === "cart" || pg === "checkout" ? "on" : ""}"><b>🛒<em id="mcc">০</em></b><span>কার্ট</span></a>`;
  document.body.append(mb);
  const lb = document.createElement("div"); lb.id = "lb"; lb.className = "lb"; lb.hidden = true; document.body.append(lb);
  badge();
  // লাইভ সাজেশন
  const inp = $("#sf input"), sg = $("#sg"); let tm;
  inp.value = param("q") || "";
  const hide = () => (sg.hidden = true);
  inp.addEventListener("input", () => {
    clearTimeout(tm); const q = inp.value.trim().toLowerCase(); if (q.length < 1) return hide();
    tm = setTimeout(async () => {
      await ensure(); const l = CACHE.filter((b) => `${b.title} ${b.author || ""}`.toLowerCase().includes(q)).slice(0, 6);
      sg.innerHTML = l.length ? l.map((b) => `<a href="book.html?id=${b.id}"><span class="im">${cover(b)}</span><span class="tx"><b>${esc(b.title)}</b><small>${esc(b.author || "")}</small></span><em>৳${bn(price(b))}</em></a>`).join("") + `<a class="all" href="books.html?q=${encodeURIComponent(inp.value.trim())}">“${esc(inp.value.trim())}” এর সব ফল দেখুন →</a>` : '<p class="nf">কোনো বই পাওয়া যায়নি</p>';
      sg.hidden = false;
    }, 150);
  });
  inp.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#sf")) hide();
    const m = e.target.closest("[data-mega]");
    if (m) { e.preventDefault(); toggleMega(); } else if (!e.target.closest("#mega")) $("#mega").hidden = true;
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#mega").hidden = true; $("#lb").hidden = true; } });
})();
async function toggleMega() {
  const m = $("#mega"); if (!m.hidden) { m.hidden = true; return; }
  const [, cats] = await Promise.all([ensure(), CATS.length ? CATS : cats0()]);
  m.innerHTML = `<div class="w"><div class="mq"><a href="books.html?view=all">📚 সব বই</a><a href="books.html?view=offers">🔥 অফার</a><a href="books.html?view=new">🆕 নতুন</a><a href="books.html?view=best">⭐ বেস্ট সেলার</a><a href="books.html?view=wish">♡ উইশলিস্ট</a></div><div class="mg">${cats.map((c) => { const l = CACHE.filter((b) => b.category_id === c.id); return `<a href="books.html?cat=${c.id}"><b>${esc(c.name)}</b><small>${bn(l.length)}টি বই</small>${l.slice(0, 2).map((b) => `<span>${esc(b.title)}</span>`).join("")}</a>`; }).join("") || '<p class="empty">কোনো ক্যাটাগরি নেই</p>'}</div></div>`;
  m.hidden = false;
}
const catbar = (cats, cur) => { const el = $("#catbar"); if (el) el.innerHTML = `<a href="#" class="mgb" data-mega>☰ ক্যাটাগরি</a><a class="${cur || location.search ? "" : "on"}" href="books.html">সব বই</a><a href="books.html?view=offers">🔥 অফার</a>${cats.map((c) => `<a class="${c.id === cur ? "on" : ""}" href="books.html?cat=${c.id}">${esc(c.name)}</a>`).join("")}`; };

// ---------- সব জায়গার ক্লিক: কার্ট, উইশলিস্ট ----------
document.addEventListener("click", (e) => {
  const x = e.target.closest("[data-add]");
  if (x) { e.preventDefault(); const b = CACHE.find((k) => k.id === x.dataset.add); if (!b) return; add(b, 1); say("কার্টে যোগ হয়েছে"); drawer(); return; }
  const w = e.target.closest("[data-wish]");
  if (w) {
    e.preventDefault(); e.stopPropagation(); const id = w.dataset.wish; let l = wish(); const on = !l.includes(id);
    l = on ? [...l, id] : l.filter((k) => k !== id); lset(WISH, l); badge();
    $$(`[data-wish="${id}"]`).forEach((k) => { k.classList.toggle("on", on); if (k.classList.contains("hrt")) k.textContent = on ? "♥" : "♡"; else k.firstElementChild && (k.firstElementChild.textContent = on ? "♥" : "♡"); });
    say(on ? "উইশলিস্টে যোগ হয়েছে" : "উইশলিস্ট থেকে সরানো হয়েছে"); if (window.__wishRefresh) window.__wishRefresh();
  }
}, true);
function drawer() {
  const d = $("#drawer"); if (!d) return;
  const rows = cart().map((i) => ({ ...i, b: CACHE.find((k) => k.id === i.id) })).filter((r) => r.b), sub = rows.reduce((a, r) => a + price(r.b) * r.qty, 0);
  d.innerHTML = `<div class="dv on"><div class="dbk"></div><aside class="dp"><div class="dh"><b>🛒 আপনার কার্ট (${bn(rows.reduce((a, r) => a + r.qty, 0))})</b><button class="x" aria-label="বন্ধ">✕</button></div><div class="dl">${rows.map((r) => `<div class="ci">${url(r.b.cover_url) ? `<img src="${esc(r.b.cover_url)}" alt="">` : '<span class="ph"></span>'}<div class="m"><b>${esc(r.b.title)}</b><small>${bn(r.qty)} × ৳${bn(price(r.b))}</small></div></div>`).join("")}</div><div class="df"><div class="r"><span>মোট</span><b>৳${bn(sub)}</b></div><a class="btn d" href="checkout.html">অর্ডার করুন</a><a class="btn o" href="cart.html">কার্ট দেখুন</a></div></aside></div>`;
  const close = () => d.firstElementChild.classList.remove("on");
  d.querySelector(".dbk").onclick = close; d.querySelector(".x").onclick = close;
  requestAnimationFrame(() => d.firstElementChild.classList.add("on"));
}
const OST = { pending: "অপেক্ষমাণ", confirmed: "নিশ্চিত", processing: "প্রস্তুত হচ্ছে", shipped: "পাঠানো হয়েছে", delivered: "ডেলিভারি সম্পন্ন", cancelled: "বাতিল" };
const OSTEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];
const dg = (x) => String(x).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const odate = (t) => { try { return dg(new Date(t).toLocaleDateString("en-GB")); } catch (e) { return ""; } };

// ---------- তালিকা (ফিল্টার/সর্ট/গ্রিড-লিস্ট/লোড মোর) ----------
const VIEWS = { all: "সব বই", offers: "🔥 অফার ও ছাড়", new: "🆕 নতুন প্রকাশিত", best: "⭐ বেস্ট সেলার", wish: "♡ আমার উইশলিস্ট" };
function listing(all, cats) {
  const U = new URLSearchParams(location.search), view = U.get("view") || "";
  const S = { cat: U.get("cat") || "", q: U.get("q") || "", sort: U.get("sort") || "", min: U.get("min") || "", max: U.get("max") || "", stock: U.get("stock") === "1", disc: U.get("disc") === "1", author: U.get("author") || "", lay: ls(LAY, "grid"), n: 12 };
  const authors = [...new Set(all.map((b) => b.author).filter(Boolean))].sort();
  const vf = (b) => (view === "offers" ? off(b) > 0 : view === "new" ? b.is_new : view === "best" ? b.is_best : view === "wish" ? wish().includes(b.id) : true);
  const sync = () => { const u = new URLSearchParams(); if (view) u.set("view", view); ["cat", "q", "sort", "min", "max", "author"].forEach((k) => S[k] && u.set(k, S[k])); if (S.stock) u.set("stock", "1"); if (S.disc) u.set("disc", "1"); history.replaceState(null, "", "books.html" + (u.toString() ? "?" + u : "")); };
  const draw = () => {
    sync();
    let l = all.filter((b) => vf(b) && (!S.cat || b.category_id === S.cat) && (!S.q || `${b.title} ${b.author || ""}`.toLowerCase().includes(S.q.toLowerCase())) && (!S.stock || b.stock > 0) && (!S.disc || off(b)) && (!S.author || b.author === S.author) && (!S.min || price(b) >= +S.min) && (!S.max || price(b) <= +S.max));
    const cmp = { low: (a, b) => price(a) - price(b), high: (a, b) => price(b) - price(a), disc: (a, b) => off(b) - off(a), new: (a, b) => String(b.created_at).localeCompare(String(a.created_at)), pop: (a, b) => (b.is_best * 2 + b.is_featured) - (a.is_best * 2 + a.is_featured) }[S.sort];
    if (cmp) l = [...l].sort(cmp);
    const cn = (c) => all.filter((b) => vf(b) && b.category_id === c).length;
    const chips = [S.q && ["q", `“${esc(S.q)}”`], S.cat && ["cat", esc(cats.find((c) => c.id === S.cat)?.name || "")], S.author && ["author", "লেখক: " + esc(S.author)], (S.min || S.max) && ["pr", `৳${bn(S.min || 0)} – ${S.max ? "৳" + bn(S.max) : "সর্বোচ্চ"}`], S.stock && ["stock", "শুধু স্টকে আছে"], S.disc && ["disc", "ছাড়ের বই"]].filter(Boolean);
    const title = S.q ? `“${esc(S.q)}” এর ফল` : S.cat ? esc(cats.find((c) => c.id === S.cat)?.name || "বই") : VIEWS[view] || "সব বই";
    const sOpt = (v, t) => `<option value="${v}" ${S.sort === v ? "selected" : ""}>${t}</option>`;
    app.innerHTML = `<div class="w"><p class="crumb"><a href="books.html">বইঘর</a> › <span>${title}</span></p><div class="lay"><aside class="side" id="side"><div class="sh2"><h3>ফিল্টার</h3><button class="x" data-f="closef" aria-label="বন্ধ">✕</button></div>
<h4>ক্যাটাগরি</h4><a href="#" class="${S.cat ? "" : "on"}" data-f="cat" data-v="">সব <em>${bn(all.filter(vf).length)}</em></a>${cats.map((c) => `<a href="#" class="${c.id === S.cat ? "on" : ""}" data-f="cat" data-v="${c.id}">${esc(c.name)} <em>${bn(cn(c.id))}</em></a>`).join("")}
<h4>দাম (৳)</h4><div class="prr"><input id="mn" type="number" min="0" placeholder="সর্বনিম্ন" value="${esc(S.min)}"><span>–</span><input id="mx" type="number" min="0" placeholder="সর্বোচ্চ" value="${esc(S.max)}"></div><div class="pre">${[[0, 300], [300, 500], [500, 800], [800, 0]].map(([a, b]) => `<button data-f="pr" data-a="${a || ""}" data-b="${b || ""}">${a && b ? `${bn(a)}–${bn(b)}` : b ? `${bn(b)} পর্যন্ত` : `${bn(a)}+`}</button>`).join("")}</div><button class="btn d sm" data-f="prok">প্রয়োগ করুন</button>
<h4>অন্যান্য</h4><label class="ck"><input type="checkbox" data-f="stock" ${S.stock ? "checked" : ""}> শুধু স্টকে আছে</label><label class="ck"><input type="checkbox" data-f="disc" ${S.disc ? "checked" : ""}> শুধু ছাড়ের বই</label>
${authors.length > 1 ? `<h4>লেখক</h4><select data-f="author"><option value="">সব লেখক</option>${authors.map((a) => `<option ${a === S.author ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>` : ""}<button class="btn o sm" data-f="reset" style="margin-top:14px">সব ফিল্টার মুছুন</button><button class="btn d sm mf" data-f="closef">${bn(l.length)}টি বই দেখুন</button></aside>
<div class="res"><div class="tb"><h2 class="sec">${title}<small>${bn(l.length)}টি বই</small></h2><div class="ctl"><button class="btn o sm fb" data-f="openf">⚙ ফিল্টার${chips.length ? " (" + bn(chips.length) + ")" : ""}</button><select id="so" aria-label="সাজান">${sOpt("", "সাধারণ")}${sOpt("new", "নতুন আগে")}${sOpt("pop", "জনপ্রিয়")}${sOpt("low", "দাম: কম → বেশি")}${sOpt("high", "দাম: বেশি → কম")}${sOpt("disc", "বেশি ছাড়")}</select><span class="lt"><button class="${S.lay === "grid" ? "on" : ""}" data-f="lay" data-v="grid" aria-label="গ্রিড">▦</button><button class="${S.lay === "list" ? "on" : ""}" data-f="lay" data-v="list" aria-label="লিস্ট">☰</button></span></div></div>
${chips.length ? `<div class="chips">${chips.map(([k, t]) => `<span>${t}<button data-f="chip" data-v="${k}" aria-label="সরান">✕</button></span>`).join("")}<button class="clr" data-f="reset">সব মুছুন</button></div>` : ""}
${l.length ? grid(l.slice(0, S.n), S.lay === "list" ? "ls" : "") + `<div class="more"><small>${bn(Math.min(S.n, l.length))} / ${bn(l.length)}টি দেখানো হচ্ছে</small>${l.length > S.n ? '<button class="btn d" data-f="more">আরও দেখুন ↓</button>' : ""}</div>` : `<div class="empty"><h3>${view === "wish" ? "উইশলিস্ট খালি" : "কোনো বই পাওয়া যায়নি"}</h3><p>${view === "wish" ? "বইয়ের কার্ডে ♡ চাপলে এখানে জমা থাকবে।" : "ফিল্টার বদলে বা অন্য নামে খুঁজে দেখুন।"}</p><a class="btn" href="books.html?view=all">সব বই দেখুন</a></div>`}</div></div></div>`;
    $("#so").onchange = (e) => { S.sort = e.target.value; S.n = 12; draw(); };
    $$("[data-f]").forEach((x) => {
      const f = x.dataset.f, v = x.dataset.v;
      if (x.tagName === "INPUT" || x.tagName === "SELECT") { x.onchange = () => { if (f === "author") S.author = x.value; else S[f] = x.checked; S.n = 12; draw(); }; return; }
      x.onclick = (e) => {
        e.preventDefault();
        if (f === "cat") S.cat = v; else if (f === "lay") { S.lay = v; lset(LAY, v); } else if (f === "more") S.n += 12;
        else if (f === "pr") { S.min = x.dataset.a; S.max = x.dataset.b; } else if (f === "prok") { S.min = $("#mn").value; S.max = $("#mx").value; }
        else if (f === "reset") { Object.assign(S, { cat: "", q: "", min: "", max: "", stock: false, disc: false, author: "" }); }
        else if (f === "chip") { if (v === "pr") { S.min = ""; S.max = ""; } else S[v] = v === "stock" || v === "disc" ? false : ""; }
        else if (f === "openf") { $("#side").classList.add("open"); return; } else if (f === "closef") { $("#side").classList.remove("open"); return; }
        if (f !== "more" && f !== "lay") S.n = 12; draw(); scrollTo({ top: f === "more" || f === "lay" ? scrollY : 0 });
      };
    });
    catbar(cats, S.cat);
  };
  window.__wishRefresh = () => { if (view === "wish") draw(); };
  draw();
}

const PAGES = {
  async home() {
    const [all, cats] = await Promise.all([ensure(), cats0()]); catbar(cats, param("cat"));
    if (param("view") === "track") return PAGES.track(cats);
    if (["cat", "q", "view", "sort", "min", "max", "stock", "disc", "author"].some((k) => param(k))) return listing(all, cats);
    renderBanners("books", $("#bnr"));
    const top = all.filter((b) => b.is_featured).concat(all).filter((b, i, a) => a.indexOf(b) === i).slice(0, 4);
    const slides = [["t1", "📖", "নতুন সেশনের", "পছন্দের বই <em>এক জায়গায়</em>", "পল্টন স্যারের নিজের লেখা বই — সরাসরি আপনার ঠিকানায়", "books.html?view=all", "সব বই দেখুন"], ["t2", "🚚", "সারা বাংলাদেশে", "<em>ক্যাশ অন</em> ডেলিভারি", "বই হাতে পেয়ে টাকা দিন, ঝামেলা ছাড়াই", "books.html?view=all", "এখনই অর্ডার করুন"], ["t3", "🏷️", "মেগা সেল", "বইয়ে <em>বিশেষ ছাড়</em>", "বাছাই করা বইয়ে আকর্ষণীয় ডিসকাউন্ট — স্টক সীমিত", "books.html?view=offers", "অফার দেখুন"], ["t4", "🎓", "ভর্তি ও চাকরি প্রস্তুতি", "সেরা <em>প্রস্তুতির</em> বই", "BCS, ভার্সিটি ভর্তি ও নার্সিং — সব এক ছাদের নিচে", "books.html?view=all", "বই বাছুন"]];
    const offers = all.filter((b) => off(b)).sort((a, b) => off(b) - off(a)), rec = recent();
    const mx = offers.length ? off(offers[0]) : 0, tile = (c, ic, h, p, href) => `<a class="pt ${c}" href="${href}"><span class="pi">${ic}</span><b>${h}</b><small>${p}</small><i>দেখুন →</i></a>`;
    app.innerHTML = `<section class="dz"><div class="w dzg"><div class="dzm"><div class="dzs">${slides.map((x, i) => { const bk = top[i]; return `<div class="sl ${x[0]} ${i ? "" : "on"}"><span class="o1"></span><span class="o2"></span><span class="o3"></span><div class="st"><span class="tg">${x[2]}</span><h1>${x[3]}</h1><p>${x[4]}</p><a class="btn" href="${x[5]}">${x[6]} →</a></div><div class="sa"><span class="big">${x[1]}</span>${bk ? `<a class="fc" href="book.html?id=${bk.id}"><div class="cv">${cover(bk)}</div></a>` : ""}${i === 2 && mx ? `<span class="bdgc">${bn(mx)}%<small>পর্যন্ত ছাড়</small></span>` : ""}</div></div>`; }).join("")}</div><div class="hd">${slides.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div><button class="ar l" type="button" aria-label="আগে">‹</button><button class="ar r" type="button" aria-label="পরে">›</button></div><div class="dzr">${tile("p1", "🔥", "ফ্ল্যাশ সেল", mx ? bn(mx) + "% পর্যন্ত ছাড়" : "সেরা দামে বই", "books.html?view=offers")}${tile("p2", "⭐", "বেস্ট সেলার", "সবার পছন্দের বই", "books.html?view=best")}</div></div></section>
<div class="w"><div class="perks"><span>🚚 সারা দেশে ডেলিভারি</span><span>💵 ক্যাশ অন ডেলিভারি</span><span>✅ স্যারের নিজের বই</span><span>📞 ফোনে নিশ্চিতকরণ</span></div>${cats.length ? `<div class="cgrid">${cats.map((c) => `<a href="books.html?cat=${c.id}"><b>${esc(c.name)}</b><small>${bn(all.filter((b) => b.category_id === c.id).length)}টি বই</small></a>`).join("")}</div>` : ""}${all.length ? shelf("⚡ ফ্ল্যাশ সেল — বিশেষ ছাড়", offers, "books.html?view=offers", "offer", "flash") + shelf("⭐ ফিচার্ড বই", all.filter((b) => b.is_featured), "books.html?view=all") + shelf("🆕 নতুন প্রকাশিত", all.filter((b) => b.is_new), "books.html?view=new") + shelf("🔥 বেস্ট সেলার", all.filter((b) => b.is_best), "books.html?view=best") + shelf("🕘 সম্প্রতি দেখেছেন", rec) +
      cats.map((c) => { const l = all.filter((b) => b.category_id === c.id); return l.length ? shelf(esc(c.name), l, "books.html?cat=" + c.id) : ""; }).join("") + `<h2 class="sec" id="all">সব বই<small>${bn(all.length)}টি</small><a href="books.html?view=all">সবগুলো দেখুন →</a></h2>${grid(all.slice(0, 12))}${all.length > 12 ? '<p class="more"><a class="btn d" href="books.html?view=all">সব বই দেখুন →</a></p>' : ""}` : '<p class="empty">বইয়ের তালিকা শীঘ্রই আসছে।</p>'}</div>`;
    const sl = $$(".dzs .sl"), dd = $$(".hd i"); let k = 0;
    const go = (n) => { k = (n + sl.length) % sl.length; sl.forEach((x, i) => x.classList.toggle("on", i === k)); dd.forEach((x, i) => x.classList.toggle("on", i === k)); };
    const t = setInterval(() => { if (!document.body.contains(sl[0])) return clearInterval(t); go(k + 1); }, 4500);
    $(".ar.l").onclick = () => go(k - 1); $(".ar.r").onclick = () => go(k + 1); dd.forEach((x, i) => x.onclick = () => go(i));
  },
  async track(cats) {
    const [M, S] = await Promise.all([me().catch(() => null), settings().catch(() => ({}))]); catbar(cats || await cats0(), "");
    const local = ls(ORD, []); let mine = [];
    if (M) { const r = await sb.from("book_orders").select("*").order("created_at", { ascending: false }).limit(30).then((x) => x, () => ({})); mine = r.data || []; }
    const tl = (s) => (s === "cancelled" ? '<p class="tl x">❌ এই অর্ডারটি বাতিল হয়েছে</p>' : `<ol class="tl">${OSTEPS.map((k, i) => `<li class="${i <= OSTEPS.indexOf(s) ? "on" : ""}"><i>${i <= OSTEPS.indexOf(s) ? "✓" : bn(i + 1)}</i>${OST[k]}</li>`).join("")}</ol>`);
    const oneOrder = (o, items) => `<div class="ord"><div class="oh"><b>অর্ডার #${esc(o.id.slice(0, 8).toUpperCase())}</b><span class="stt ${o.status}">${OST[o.status] || o.status}</span></div><small>${odate(o.created_at)} · মোট ৳${bn(o.total)}</small>${tl(o.status)}${items.length ? `<ul>${items.map((i) => `<li>${esc(i.title)} × ${bn(i.qty)}</li>`).join("")}</ul>` : ""}</div>`;
    const draw = async (q) => {
      const out = $("#tr"); q = q.replace(/[^0-9a-f]/gi, "").toLowerCase(); if (q.length < 4) { out.innerHTML = '<p class="empty">অন্তত ৪টি অক্ষর/সংখ্যা দিন।</p>'; return; }
      const o = mine.find((x) => x.id.replace(/-/g, "").startsWith(q));
      if (o) { const { data } = await sb.from("book_order_items").select("*").eq("order_id", o.id); out.innerHTML = oneOrder(o, data || []); return; }
      const l = local.find((x) => x.id.replace(/-/g, "").startsWith(q));
      out.innerHTML = l ? `<div class="ord"><div class="oh"><b>অর্ডার #${esc(l.id.slice(0, 8).toUpperCase())}</b><span class="stt pending">জমা হয়েছে</span></div><small>${odate(l.at)} · মোট ৳${bn(l.total)}</small><p>আপনার অর্ডারটি আমাদের কাছে পৌঁছেছে। আমরা ফোনে নিশ্চিত করব।${M ? "" : " বর্তমান অবস্থা লাইভ দেখতে লগইন করুন।"}</p><ul>${(l.items || []).map((i) => `<li>${esc(i.title)} × ${bn(i.qty)}</li>`).join("")}</ul>${M ? "" : '<a class="btn d sm" href="login.html?next=books.html%3Fview%3Dtrack">লগইন করুন</a>'}</div>` : `<p class="empty">এই নম্বরে কোনো অর্ডার পাওয়া যায়নি।${M ? "" : " অর্ডারের সর্বশেষ অবস্থা দেখতে লগইন করুন।"}${S.phone ? ` অথবা ফোন করুন: ${esc(S.phone)}` : ""}</p>`;
    };
    app.innerHTML = `<div class="w"><p class="crumb"><a href="books.html">বইঘর</a> › <span>অর্ডার ট্র্যাক</span></p><h2 class="sec">📦 অর্ডার ট্র্যাক করুন</h2><form class="trk" id="tf"><input id="tq" placeholder="অর্ডার নম্বর লিখুন (যেমন: A1B2C3D4)" required><button class="btn d">খুঁজুন</button></form><div id="tr"></div>${mine.length ? `<h3 class="sec">আমার সাম্প্রতিক অর্ডার</h3><div id="my">${mine.slice(0, 8).map((o) => oneOrder(o, [])).join("")}</div>` : local.length ? `<h3 class="sec">এই ডিভাইস থেকে করা অর্ডার</h3>${local.map((l) => `<div class="ord"><div class="oh"><b>#${esc(l.id.slice(0, 8).toUpperCase())}</b><button class="btn o sm" data-t="${l.id}">অবস্থা দেখুন</button></div><small>${odate(l.at)} · মোট ৳${bn(l.total)}</small></div>`).join("")}` : ""}${M ? "" : '<p class="hint">💡 লগইন করা অ্যাকাউন্ট থেকে অর্ডার করলে এখানে অর্ডারের লাইভ অবস্থা দেখা যায়।</p>'}</div>`;
    $("#tf").onsubmit = (e) => { e.preventDefault(); draw($("#tq").value); };
    $$("[data-t]").forEach((x) => x.onclick = () => { $("#tq").value = x.dataset.t.slice(0, 8); draw(x.dataset.t); scrollTo({ top: 0 }); });
    const q0 = param("track"); if (q0) { $("#tq").value = q0; draw(q0); }
  },
  async detail() {
    const [{ data: b }, cats, all, S] = await Promise.all([sb.from("books").select("*,book_categories(name)").eq("id", param("id")).eq("is_published", true).maybeSingle(), cats0(), ensure(), settings().catch(() => ({}))]);
    catbar(cats, b?.category_id);
    if (!b) { app.innerHTML = '<div class="w empty">বইটি পাওয়া যায়নি। <a class="btn" href="books.html">সব বই</a></div>'; return; }
    if (!CACHE.some((k) => k.id === b.id)) CACHE.push(b);
    document.title = b.title + " | বইঘর";
    const rv = recent().filter((x) => x.id !== b.id); lset(RECENT, [b.id, ...ls(RECENT, []).filter((k) => k !== b.id)].slice(0, 12));
    const pics = [b.cover_url, ...String(b.gallery || "").split(/[\s,]+/)].filter((x, i, a) => url(x) && a.indexOf(x) === i);
    const rel = all.filter((x) => x.id !== b.id && x.category_id === b.category_id).concat(all.filter((x) => x.id !== b.id && x.category_id !== b.category_id)).slice(0, 10), ship = shipOf(S);
    let qty = 1; const cn = b.book_categories?.name, link = location.href;
    const rows = [["লেখক", b.author], ["ক্যাটাগরি", cn], ["মূল্য", "৳" + bn(b.price)], ["ছাড়ের মূল্য", off(b) ? "৳" + bn(price(b)) : ""], ["স্টক", b.stock > 0 ? bn(b.stock) + "টি" : "স্টক শেষ"]].filter((r) => r[1]);
    app.innerHTML = `<div class="w"><p class="crumb"><a href="books.html">বইঘর</a> › ${cn ? `<a href="books.html?cat=${b.category_id}">${esc(cn)}</a> › ` : ""}<span>${esc(b.title)}</span></p><div class="det"><div class="gal"><div class="big" id="big">${cover(b)}</div>${pics.length > 1 ? `<div class="th">${pics.map((p, i) => `<img src="${esc(p)}" class="${i ? "" : "on"}" alt="">`).join("")}</div>` : ""}<p class="zh">🔍 জুম করতে ছবির উপর মাউস রাখুন বা ট্যাপ করুন</p></div>
<div class="dt"><div class="tl2"><h1>${esc(b.title)}</h1><button class="hrt big2 ${wish().includes(b.id) ? "on" : ""}" data-wish="${b.id}" aria-label="উইশলিস্ট">${wish().includes(b.id) ? "♥" : "♡"}</button></div><p class="au">${b.author ? "লেখক: <a href=\"books.html?author=" + encodeURIComponent(b.author) + "\"><b>" + esc(b.author) + "</b></a>" : ""}${cn ? ` · ক্যাটাগরি: <a href="books.html?cat=${b.category_id}"><b>${esc(cn)}</b></a>` : ""}</p><div class="bdg">${b.is_new ? '<span class="nw">নতুন</span>' : ""}${b.is_best ? '<span class="bs">বেস্ট সেলার</span>' : ""}${b.is_featured ? '<span class="ft2">ফিচার্ড</span>' : ""}</div>
<div class="pbox"><div class="pr"><b>৳${bn(price(b))}</b>${off(b) ? `<s>৳${bn(b.price)}</s><span class="pc">${bn(off(b))}% ছাড় · সাশ্রয় ৳${bn(b.price - price(b))}</span>` : ""}</div><p>${stock(b)}</p>
${b.stock > 0 ? `<div class="qrow"><span class="qty"><button id="mi" aria-label="কমান">−</button><span id="qv">১</span><button id="pl" aria-label="বাড়ান">+</button></span><span class="qt">মোট: <b id="qtot">৳${bn(price(b))}</b></span></div><div class="acts"><button class="btn d" id="ad">🛒 কার্টে যোগ করুন</button><button class="btn" id="bn">এখনই কিনুন</button></div>` : '<div class="acts"><button class="btn" disabled>স্টক শেষ</button></div>'}
<div class="dbx"><h4>🚚 ডেলিভারি তথ্য</h4><ul><li>ডেলিভারি চার্জ: <b>৳${bn(ship)}</b> (সারা দেশ)</li>${FREE(S) ? `<li>৳${bn(FREE(S))} বা তার বেশি কিনলে <b>ফ্রি ডেলিভারি</b></li>` : ""}<li>💵 ক্যাশ অন ডেলিভারি${S.bkash_number ? " · bKash-ও চলবে" : ""}</li><li>📞 অর্ডারের পর ফোনে নিশ্চিত করা হবে ও ডেলিভারির সময় জানানো হবে</li></ul></div>
<div class="shr"><span>শেয়ার:</span><a target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(b.title + " " + link)}">WhatsApp</a><a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}">Facebook</a><button id="cp">🔗 লিংক কপি</button></div></div>
<div class="tabs"><div class="tbh"><button class="on" data-tab="0">বিবরণ</button><button data-tab="1">বিস্তারিত তথ্য</button><button data-tab="2">রিভিউ</button></div>
<div class="tp info on">${b.description ? esc(b.description) : "এই বইয়ের বিবরণ শীঘ্রই যোগ করা হবে।"}</div>
<div class="tp info"><table class="spec">${rows.map((r) => `<tr><th>${r[0]}</th><td>${esc(r[1])}</td></tr>`).join("")}</table>${b.details ? `<div class="dd">${esc(b.details)}</div>` : ""}</div>
<div class="tp info"><div class="rv">⭐ এখনো কোনো রিভিউ নেই।<br><small>বইটি পড়ে থাকলে আপনার মতামত জানাতে শীঘ্রই রিভিউ দেওয়ার সুবিধা আসছে।</small></div></div></div></div></div>${shelf("📚 সম্পর্কিত বই", rel)}${shelf("🕘 সম্প্রতি দেখেছেন", rv)}</div>`;
    $$(".th img").forEach((i) => i.onclick = () => { $("#big").innerHTML = `<img src="${i.src}" alt="">`; $$(".th img").forEach((x) => x.classList.toggle("on", x === i)); });
    const big = $("#big");
    big.onmousemove = (e) => { const im = big.querySelector("img"); if (!im || matchMedia("(hover:none)").matches) return; const r = big.getBoundingClientRect(); im.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; im.style.transform = "scale(2)"; };
    big.onmouseleave = () => { const im = big.querySelector("img"); if (im) im.style.transform = ""; };
    big.onclick = () => { const im = big.querySelector("img"); if (!im) return; const lb = $("#lb"); lb.innerHTML = `<img src="${im.src}" alt=""><button aria-label="বন্ধ">✕</button>`; lb.hidden = false; lb.onclick = () => (lb.hidden = true); };
    $$("[data-tab]").forEach((t) => t.onclick = () => { $$("[data-tab]").forEach((x) => x.classList.toggle("on", x === t)); $$(".tp").forEach((p, i) => p.classList.toggle("on", i === +t.dataset.tab)); });
    $("#cp").onclick = async () => { try { if (navigator.share) await navigator.share({ title: b.title, url: link }); else { await navigator.clipboard.writeText(link); say("লিংক কপি হয়েছে"); } } catch (e) { say("লিংক: " + link); } };
    if (b.stock > 0) {
      const set = (n) => { qty = Math.max(1, Math.min(b.stock, n)); $("#qv").textContent = bn(qty); $("#qtot").textContent = "৳" + bn(price(b) * qty); };
      $("#mi").onclick = () => set(qty - 1); $("#pl").onclick = () => set(qty + 1);
      $("#ad").onclick = () => { add(b, qty); say("কার্টে যোগ হয়েছে"); drawer(); };
      $("#bn").onclick = () => { add(b, qty); location.href = "checkout.html"; };
    }
  },
  async cart() {
    cats0().then((c) => catbar(c));
    const c = cart(), [all, S] = await Promise.all([c.length ? ensure() : [], settings().catch(() => ({}))]), ship = shipOf(S);
    const rows = c.map((i) => ({ ...i, b: all.find((x) => x.id === i.id) })).filter((r) => r.b);
    if (rows.length !== c.length) saveCart(rows.map(({ id, qty }) => ({ id, qty })));
    const emptyView = () => { app.innerHTML = '<div class="w empty"><h2>🛒 আপনার কার্ট খালি</h2><p>পছন্দের বই বেছে কার্টে যোগ করুন।</p><a class="btn" href="books.html">বই দেখুন</a> <a class="btn o" href="books.html?view=wish">♡ উইশলিস্ট</a></div>'; };
    if (!rows.length) return emptyView();
    const draw = () => {
      if (!rows.length) return emptyView();
      const sub = rows.reduce((a, r) => a + price(r.b) * r.qty, 0), dl = FREE(S) && sub >= FREE(S) ? 0 : ship;
      app.innerHTML = `<div class="w"><h2 class="sec">🛒 শপিং কার্ট<small>${bn(rows.length)}টি বই</small></h2><div class="cl"><div>${rows.map((r, i) => `<div class="ci">${url(r.b.cover_url) ? `<img src="${esc(r.b.cover_url)}" alt="">` : '<span class="ph"></span>'}<div class="m"><a href="book.html?id=${r.id}"><b>${esc(r.b.title)}</b></a><small>${esc(r.b.author || "")}</small><div class="pr"><b>৳${bn(price(r.b))}</b>${off(r.b) ? `<s>৳${bn(r.b.price)}</s>` : ""}</div>${r.qty >= r.b.stock ? `<small class="warn">সর্বোচ্চ ${bn(r.b.stock)}টি পাওয়া যাবে</small>` : ""}<div class="la"><button data-w="${i}">♡ পরে কিনব</button><button data-x="${i}">🗑 সরান</button></div></div><div class="rt"><span class="qty"><button data-m="${i}" aria-label="কমান">−</button><span>${bn(r.qty)}</span><button data-p="${i}" aria-label="বাড়ান">+</button></span><b>৳${bn(price(r.b) * r.qty)}</b></div></div>`).join("")}</div>
<aside class="sum"><h3 style="margin:0 0 8px">অর্ডার সারাংশ</h3>${free(sub, S)}<div class="r"><span>সাবটোটাল</span><b>৳${bn(sub)}</b></div><div class="r"><span>ডেলিভারি চার্জ</span><b>${dl ? "৳" + bn(dl) : "ফ্রি"}</b></div><div class="r t"><span>মোট</span><span>৳${bn(sub + dl)}</span></div><a class="btn d" style="display:block;text-align:center;margin-top:12px" href="checkout.html">চেকআউটে যান →</a><a class="btn o" style="display:block;text-align:center;margin-top:8px" href="books.html">আরও বই কিনুন</a></aside></div></div>`;
      $$("[data-m]").forEach((x) => x.onclick = () => { const r = rows[x.dataset.m]; r.qty = Math.max(1, r.qty - 1); sync(); });
      $$("[data-p]").forEach((x) => x.onclick = () => { const r = rows[x.dataset.p]; r.qty = Math.min(r.b.stock, r.qty + 1); sync(); });
      $$("[data-x]").forEach((x) => x.onclick = () => { rows.splice(x.dataset.x, 1); sync(); });
      $$("[data-w]").forEach((x) => x.onclick = () => { const r = rows.splice(x.dataset.w, 1)[0]; const w = wish(); if (!w.includes(r.id)) lset(WISH, [...w, r.id]); say("উইশলিস্টে রাখা হয়েছে"); sync(); });
    };
    const sync = () => { saveCart(rows.map(({ id, qty }) => ({ id, qty }))); draw(); };
    draw();
  },
  async checkout() {
    cats0().then((c) => catbar(c));
    const c = cart(), [all, S] = await Promise.all([c.length ? ensure() : [], settings().catch(() => ({}))]), ship = shipOf(S);
    const rows = c.map((i) => ({ ...i, b: all.find((x) => x.id === i.id) })).filter((r) => r.b);
    if (!rows.length) { app.innerHTML = '<div class="w empty"><h2>কার্ট খালি</h2><a class="btn" href="books.html">বই দেখুন</a></div>'; return; }
    const M = await me().catch(() => null), p = M?.profile || {}, sv = ls(CUST, {}), sub = rows.reduce((a, r) => a + price(r.b) * r.qty, 0), dl = FREE(S) && sub >= FREE(S) ? 0 : ship, bk = (S.bkash_number || "").trim();
    app.innerHTML = `<div class="w"><p class="crumb"><a href="cart.html">কার্ট</a> › <span>চেকআউট</span></p><h2 class="sec">চেকআউট</h2><form class="cl fm" id="of"><div><h4>📍 ডেলিভারির তথ্য</h4><label for="n">আপনার নাম *</label><input id="n" required autocomplete="name" value="${esc(sv.n || p.full_name || "")}"><label for="ph">মোবাইল নম্বর *</label><input id="ph" required inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" value="${esc(sv.ph || p.phone || "")}"><label for="ad">ডেলিভারি ঠিকানা *</label><textarea id="ad" rows="3" required autocomplete="street-address" placeholder="বাসা/রোড, থানা, জেলা">${esc(sv.ad || p.address || "")}</textarea><label for="nt">নোট (ঐচ্ছিক)</label><input id="nt">
<h4 style="margin-top:18px">💳 পেমেন্ট পদ্ধতি</h4><label class="pm"><input type="radio" name="pay" value="cod" checked><span><b>💵 ক্যাশ অন ডেলিভারি</b><small>বই হাতে পেয়ে টাকা দিন</small></span></label>${bk ? `<label class="pm"><input type="radio" name="pay" value="bkash"><span><b>📲 bKash (আগাম পেমেন্ট)</b><small>পার্সোনাল নম্বর: <b>${esc(bk)}</b> — Send Money করে TrxID দিন</small></span></label><div id="bkx" hidden><label for="tx">bKash TrxID *</label><input id="tx" placeholder="যেমন: 9AB3CD4EFG"></div>` : ""}
<label class="ck" style="margin-top:14px"><input type="checkbox" id="sv" checked> পরের বারের জন্য আমার তথ্য এই ডিভাইসে সেভ রাখুন</label></div>
<aside class="sum"><h3 style="margin:0 0 8px">অর্ডার সারাংশ</h3>${rows.map((r) => `<div class="r"><span>${esc(r.b.title)} × ${bn(r.qty)}</span><b>৳${bn(price(r.b) * r.qty)}</b></div>`).join("")}${free(sub, S)}<div class="r"><span>সাবটোটাল</span><b>৳${bn(sub)}</b></div><div class="r"><span>ডেলিভারি চার্জ</span><b>${dl ? "৳" + bn(dl) : "ফ্রি"}</b></div><div class="r t"><span>মোট</span><span>৳${bn(sub + dl)}</span></div><button class="btn d" style="width:100%;margin-top:12px" id="go">অর্ডার নিশ্চিত করুন</button><p class="hint">অর্ডারের পর আমরা ফোনে নিশ্চিত করব।</p></aside></form></div>`;
    $$("[name=pay]").forEach((r) => r.onchange = () => { if ($("#bkx")) { $("#bkx").hidden = r.value !== "bkash" || !r.checked; $("#tx").required = r.value === "bkash"; } });
    $("#of").onsubmit = async (e) => {
      e.preventDefault(); const go = $("#go");
      let ph = $("#ph").value.replace(/[\s-]/g, "").replace(/^(\+?88)/, ""); ph = ph.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));
      if (!/^01\d{9}$/.test(ph)) { $("#ph").focus(); return say("সঠিক মোবাইল নম্বর দিন (১১ অঙ্ক, 01 দিয়ে শুরু)"); }
      const pay = ($("[name=pay]:checked") || {}).value || "cod", tx = $("#tx") ? $("#tx").value.trim() : "";
      const note = (pay === "bkash" ? `[bKash, TrxID: ${tx}] ` : "[ক্যাশ অন ডেলিভারি] ") + $("#nt").value;
      go.disabled = true; go.textContent = "অর্ডার হচ্ছে...";
      const { data, error } = await sb.rpc("place_order", { p_name: $("#n").value, p_phone: ph, p_address: $("#ad").value, p_note: note.trim(), p_items: rows.map((r) => ({ id: r.id, qty: r.qty })) });
      if (error) { go.disabled = false; go.textContent = "অর্ডার নিশ্চিত করুন"; return say(error.message); }
      if ($("#sv").checked) lset(CUST, { n: $("#n").value, ph, ad: $("#ad").value }); else lset(CUST, {});
      const id = String(data), tot = sub + dl;
      lset(ORD, [{ id, total: tot, at: new Date().toISOString(), pay, items: rows.map((r) => ({ title: r.b.title, qty: r.qty })) }, ...ls(ORD, [])].slice(0, 20));
      saveCart([]); scrollTo({ top: 0 });
      app.innerHTML = `<div class="w"><div class="ok"><div class="tick">✓</div><h2>অর্ডার সফলভাবে হয়েছে!</h2><p>ধন্যবাদ, ${esc($("#n").value)}। আপনার অর্ডার নম্বর:</p><div class="onum">${esc(id.slice(0, 8).toUpperCase())}</div><div class="sm2"><div class="r"><span>পেমেন্ট</span><b>${pay === "bkash" ? "bKash (যাচাইয়ের অপেক্ষায়)" : "ক্যাশ অন ডেলিভারি"}</b></div><div class="r"><span>মোবাইল</span><b>${dg(ph)}</b></div><div class="r"><span>ঠিকানা</span><b>${esc($("#ad").value)}</b></div>${rows.map((r) => `<div class="r"><span>${esc(r.b.title)} × ${bn(r.qty)}</span><b>৳${bn(price(r.b) * r.qty)}</b></div>`).join("")}<div class="r"><span>ডেলিভারি</span><b>${dl ? "৳" + bn(dl) : "ফ্রি"}</b></div><div class="r t"><span>মোট</span><b>৳${bn(tot)}</b></div></div><p>আমরা শীঘ্রই ফোনে আপনার অর্ডার নিশ্চিত করব। অর্ডার নম্বরটি সংরক্ষণ করুন।</p><div class="acts" style="justify-content:center"><a class="btn d" href="books.html?view=track&track=${id.slice(0, 8)}">📦 অর্ডার ট্র্যাক করুন</a><a class="btn" href="books.html">আরও বই দেখুন</a></div></div></div>`;
    };
  },
};
badge();
PAGES[document.body.dataset.page]().catch((e) => { console.error(e); app.innerHTML = `<div class="w empty">লোড করা যায়নি: ${esc(e.message || "")}<br><small>Supabase-এ setup.sql চালানো হয়েছে কিনা দেখুন।</small></div>`; });
