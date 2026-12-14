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
const can = (b) => b.stock > 0 || !!b.preorder, maxq = (b) => (b.stock > 0 ? b.stock : 20);
const stock = (b) => (b.stock > 0 ? `<span class="st in">স্টকে আছে${b.stock < 6 ? " (মাত্র " + bn(b.stock) + "টি)" : ""}</span>` : b.preorder ? '<span class="st pre">প্রি-অর্ডার চলছে — স্টকে এলে পাঠানো হবে</span>' : '<span class="st out">স্টক শেষ</span>');
const stars = (r) => { const f = Math.round(r * 2) / 2; return `<span class="str" aria-label="রেটিং ${bn(r)}">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= f ? "f" : i - 0.5 === f ? "h" : ""}">★</i>`).join("")}</span>`; };
const rateLine = (b) => (b.rc ? `<span class="rt2">${stars(b.avg)}<small>${bn(b.avg)} (${bn(b.rc)})</small></span>` : "");
const normPhone = (v) => String(v).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[\s-]/g, "").replace(/^(\+?88)/, "");
const viewSrc = (u) => { const m = String(u).match(/drive\.google\.com\/file\/d\/([^/?#]+)/) || String(u).match(/[?&]id=([^&]+)/); return m && /drive\.google/.test(u) ? `https://drive.google.com/file/d/${m[1]}/preview` : /\.pdf($|\?)/i.test(u) ? `https://docs.google.com/gview?embedded=1&url=${encodeURIComponent(u)}` : u; };
function modal(html) { let m = $("#md"); if (!m) { m = document.createElement("div"); m.id = "md"; m.className = "md"; document.body.append(m); m.onclick = (e) => { if (e.target === m || e.target.closest("[data-x]")) { m.hidden = true; m.innerHTML = ""; } }; } m.innerHTML = `<div class="mc2"><button class="mx" data-x aria-label="বন্ধ">✕</button>${html}</div>`; m.hidden = false; return m; }
function notifyMe(b) {
  const m = modal(`<h3>🔔 স্টকে এলে জানান</h3><p>“${esc(b.title)}” স্টকে এলে এই নম্বরে জানানো হবে।</p><form id="nf"><input id="np" inputmode="tel" placeholder="01XXXXXXXXX" value="${esc(ls(CUST, {}).ph || "")}" required><button class="btn d">অনুরোধ পাঠান</button></form>`);
  $("#nf").onsubmit = async (e) => { e.preventDefault(); const ph = normPhone($("#np").value); if (!/^01\d{9}$/.test(ph)) return say("সঠিক মোবাইল নম্বর দিন"); const { error } = await sb.from("book_notify").insert({ book_id: b.id, phone: ph }); if (error && error.code !== "23505") return say("এখন অনুরোধ নেওয়া যাচ্ছে না"); m.hidden = true; say("ঠিক আছে, স্টকে এলে জানাব ✓"); };
}
function sampleView(b) { modal(`<h3>📖 ${esc(b.title)} — একটু পড়ে দেখুন</h3><iframe class="smp" src="${esc(viewSrc(b.sample_url))}" loading="lazy" title="স্যাম্পল"></iframe><p><a class="btn o sm" target="_blank" rel="noopener" href="${esc(b.sample_url)}">নতুন ট্যাবে খুলুন ↗</a></p>`); }
const cover = (b) => (url(b.cover_url) ? `<img src="${esc(b.cover_url)}" alt="${esc(b.title)}" loading="lazy">` : esc((b.title || "?")[0]));
const say = (m) => { const t = document.createElement("div"); t.className = "tt"; t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2200); };
const heart = (id) => `<button class="hrt ${wish().includes(id) ? "on" : ""}" data-wish="${id}" aria-label="উইশলিস্ট">${wish().includes(id) ? "♥" : "♡"}</button>`;
const card = (b) => `<div class="bc ${can(b) ? "" : "so"}"><a class="bl" href="book.html?id=${b.id}"><div class="bgs">${off(b) ? `<span class="tg">${bn(off(b))}% ছাড়</span>` : ""}${b.is_new ? '<span class="nw">নতুন</span>' : ""}${b.is_best ? '<span class="bs">বেস্ট সেলার</span>' : ""}${b.preorder && b.stock < 1 ? '<span class="pq">প্রি-অর্ডার</span>' : ""}</div><div class="cv">${cover(b)}${can(b) ? "" : '<span class="sold">স্টক শেষ</span>'}</div><div class="bd"><b class="tt2">${esc(b.title)}</b><small>${esc(b.author || "")}</small>${rateLine(b)}<div class="pr"><b>৳${bn(price(b))}</b>${off(b) ? `<s>৳${bn(b.price)}</s>` : ""}</div>${b.stock > 0 && b.stock < 6 ? `<span class="st low">মাত্র ${bn(b.stock)}টি আছে</span>` : ""}<p class="ds">${esc((b.description || "").slice(0, 160))}</p></div></a>${heart(b.id)}${can(b) ? `<button class="btn ac" data-add="${b.id}">${b.stock > 0 ? "🛒 কার্টে নিন" : "📅 প্রি-অর্ডার"}</button>` : `<button class="btn ac nt" data-notify="${b.id}">🔔 স্টকে এলে জানান</button>`}</div>`;
const grid = (l, cls = "") => (l.length ? `<div class="bg ${cls}">${l.map(card).join("")}</div>` : '<p class="empty">এই অংশে কোনো বই নেই।</p>');
const shelf = (t, l, more, id, cls = "") => (l.length ? `<section class="shelf ${cls}" ${id ? `id="${id}"` : ""}><h2 class="sec">${t}${more ? `<a href="${more}">সব দেখুন →</a>` : ""}</h2><div class="rail">${l.slice(0, 14).map(card).join("")}</div></section>` : "");
const add = (b, qty) => { const c = cart(), x = c.find((i) => i.id === b.id); if (x) x.qty = Math.min(maxq(b), x.qty + qty); else c.push({ id: b.id, qty: Math.min(maxq(b), qty) }); saveCart(c); };
let CACHE = [], BP = null, CATS = [];
const cats0 = () => sb.from("book_categories").select("*").order("sort_order").then((r) => (CATS = r.data || []), () => []);
async function books() {
  const { data, error } = await sb.from("books").select("*").eq("is_published", true).order("sort_order").order("created_at", { ascending: false }); if (error) throw error;
  const st = await sb.from("book_rating_stats").select("*").then((r) => r.data || [], () => []), m = Object.fromEntries(st.map((x) => [x.book_id, x]));
  return (data || []).map((b) => (m[b.id] ? { ...b, avg: +m[b.id].avg_rating, rc: +m[b.id].review_count } : b));
}
const ensure = () => BP || (BP = books().then((l) => (CACHE = l), () => CACHE));
const recent = () => ls(RECENT, []).map((id) => CACHE.find((b) => b.id === id)).filter(Boolean);
const FREE = (S) => (/^\d+$/.test(S.free_delivery_min || "") && +S.free_delivery_min > 0 ? +S.free_delivery_min : 0);
const AREA = "pa_area", CPN = "pa_coupon", area = () => ls(AREA, "outside"), coupon = () => ls(CPN, null);
const shipOf = (S, a = area()) => { const k = a === "dhaka" ? "book_delivery_dhaka" : "book_delivery_outside"; return /^\d+$/.test(S[k] || "") ? +S[k] : /^\d+$/.test(S.book_delivery_charge || "") ? +S.book_delivery_charge : 60; };
async function checkCoupon(code, sub) { const { data, error } = await sb.rpc("check_coupon", { p_code: code, p_subtotal: sub }); if (error) return { ok: false, message: "কুপন সুবিধা এখনো চালু হয়নি" }; return data; }
const calc = (sub, S) => { const c = coupon(); let disc = 0, fs = false; if (c && c.ok) { disc = Math.min(sub, +c.discount || 0); fs = !!c.free_shipping; } const dl = fs || (FREE(S) && sub >= FREE(S)) ? 0 : shipOf(S); return { disc, dl, total: Math.max(0, sub - disc) + dl }; };
const revalidate = async (sub) => { const c = coupon(); if (!c || !c.code) return; const r = await checkCoupon(c.code, sub); lset(CPN, r.ok ? { ...r, code: c.code } : null); if (!r.ok) say(r.message); };
const couponBox = (sub) => { const c = coupon(); return `<div class="cpn"><b>🎟️ কুপন কোড</b>${c && c.ok ? `<div class="cok"><span>✓ <b>${esc(c.code)}</b> — ${esc(c.message || "")}</span><button type="button" data-cx>সরান</button></div>` : `<div class="cin"><input id="cpi" placeholder="কুপন কোড লিখুন" autocomplete="off"><button type="button" class="btn o sm" data-ca>প্রয়োগ</button></div>`}</div>`; };
const areaBox = (S) => `<div class="arb"><b>📍 ডেলিভারি এলাকা</b><label class="${area() === "dhaka" ? "on" : ""}"><input type="radio" name="ar" value="dhaka" ${area() === "dhaka" ? "checked" : ""}> ঢাকা সিটি <em>৳${bn(shipOf(S, "dhaka"))}</em></label><label class="${area() === "outside" ? "on" : ""}"><input type="radio" name="ar" value="outside" ${area() === "outside" ? "checked" : ""}> ঢাকার বাইরে <em>৳${bn(shipOf(S, "outside"))}</em></label></div>`;
const sumRows = (sub, S) => { const k = calc(sub, S); return `${free(sub, S)}<div class="r"><span>সাবটোটাল</span><b>৳${bn(sub)}</b></div>${k.disc ? `<div class="r dc"><span>কুপন ছাড়</span><b>− ৳${bn(k.disc)}</b></div>` : ""}<div class="r"><span>ডেলিভারি চার্জ</span><b>${k.dl ? "৳" + bn(k.dl) : "ফ্রি"}</b></div><div class="r t"><span>মোট</span><span>৳${bn(k.total)}</span></div>`; };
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
  if (x) { e.preventDefault(); const b = CACHE.find((k) => k.id === x.dataset.add); if (!b) return; add(b, 1); say(b.stock > 0 ? "কার্টে যোগ হয়েছে" : "প্রি-অর্ডারের জন্য কার্টে যোগ হয়েছে"); drawer(); return; }
  const nt = e.target.closest("[data-notify]");
  if (nt) { e.preventDefault(); const b = CACHE.find((k) => k.id === nt.dataset.notify); if (b) notifyMe(b); return; }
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
const OST = { pending: "অপেক্ষমাণ", confirmed: "নিশ্চিত", processing: "প্যাকিং হচ্ছে", shipped: "পাঠানো হয়েছে", delivered: "ডেলিভারি সম্পন্ন", cancelled: "বাতিল", returned: "ফেরত" };
const OSTEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];
const dg = (x) => String(x).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const odate = (t) => { try { return dg(new Date(t).toLocaleDateString("en-GB")); } catch (e) { return ""; } };

function authorHead(all, name) {
  const l = all.filter((b) => b.author === name), rc = l.reduce((a, b) => a + (b.rc || 0), 0), av = rc ? l.reduce((a, b) => a + (b.avg || 0) * (b.rc || 0), 0) / rc : 0, pubs = [...new Set(l.map((b) => b.publisher).filter(Boolean))];
  return `<div class="auh"><span class="avt">${esc(name[0] || "?")}</span><div><small>লেখক</small><h2>${esc(name)}</h2><p>${bn(l.length)}টি বই${rc ? ` · ${stars(av)} <b>${bn(Math.round(av * 10) / 10)}</b> (${bn(rc)} রিভিউ)` : ""}${pubs.length ? ` · প্রকাশনী: ${pubs.map(esc).join(", ")}` : ""}</p></div></div>`;
}
const authorStrip = (all) => { const m = {}; all.forEach((b) => b.author && (m[b.author] = (m[b.author] || 0) + 1)); const top = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 10); return top.length > 1 ? `<section class="shelf"><h2 class="sec">✍️ জনপ্রিয় লেখক</h2><div class="aus">${top.map(([n, c]) => `<a href="books.html?author=${encodeURIComponent(n)}"><span class="avt">${esc(n[0])}</span><b>${esc(n)}</b><small>${bn(c)}টি বই</small></a>`).join("")}</div></section>` : ""; };
// ---------- তালিকা (ফিল্টার/সর্ট/গ্রিড-লিস্ট/লোড মোর) ----------
const VIEWS = { all: "সব বই", offers: "🔥 অফার ও ছাড়", new: "🆕 নতুন প্রকাশিত", best: "⭐ বেস্ট সেলার", pre: "📅 প্রি-অর্ডার", rated: "🌟 সর্বোচ্চ রেটিং", wish: "♡ আমার উইশলিস্ট" };
function listing(all, cats) {
  const U = new URLSearchParams(location.search), view = U.get("view") || "";
  const S = { cat: U.get("cat") || "", q: U.get("q") || "", sort: U.get("sort") || "", min: U.get("min") || "", max: U.get("max") || "", stock: U.get("stock") === "1", disc: U.get("disc") === "1", author: U.get("author") || "", pub: U.get("pub") || "", rate: U.get("rate") || "", lay: ls(LAY, "grid"), n: 12 };
  const authors = [...new Set(all.map((b) => b.author).filter(Boolean))].sort(), pubs = [...new Set(all.map((b) => b.publisher).filter(Boolean))].sort();
  const vf = (b) => (view === "offers" ? off(b) > 0 : view === "new" ? b.is_new : view === "best" ? b.is_best : view === "pre" ? b.preorder : view === "rated" ? (b.avg || 0) >= 4 : view === "wish" ? wish().includes(b.id) : true);
  const sync = () => { const u = new URLSearchParams(); if (view) u.set("view", view); ["cat", "q", "sort", "min", "max", "author", "pub", "rate"].forEach((k) => S[k] && u.set(k, S[k])); if (S.stock) u.set("stock", "1"); if (S.disc) u.set("disc", "1"); history.replaceState(null, "", "books.html" + (u.toString() ? "?" + u : "")); };
  const draw = () => {
    sync();
    let l = all.filter((b) => vf(b) && (!S.cat || b.category_id === S.cat) && (!S.q || `${b.title} ${b.author || ""}`.toLowerCase().includes(S.q.toLowerCase())) && (!S.stock || b.stock > 0) && (!S.disc || off(b)) && (!S.author || b.author === S.author) && (!S.pub || b.publisher === S.pub) && (!S.rate || (b.avg || 0) >= +S.rate) && (!S.min || price(b) >= +S.min) && (!S.max || price(b) <= +S.max));
    const cmp = { low: (a, b) => price(a) - price(b), high: (a, b) => price(b) - price(a), disc: (a, b) => off(b) - off(a), new: (a, b) => String(b.created_at).localeCompare(String(a.created_at)), rate: (a, b) => (b.avg || 0) - (a.avg || 0) || (b.rc || 0) - (a.rc || 0), pop: (a, b) => (b.is_best * 2 + b.is_featured) - (a.is_best * 2 + a.is_featured) }[S.sort];
    if (cmp) l = [...l].sort(cmp);
    const cn = (c) => all.filter((b) => vf(b) && b.category_id === c).length;
    const chips = [S.q && ["q", `“${esc(S.q)}”`], S.cat && ["cat", esc(cats.find((c) => c.id === S.cat)?.name || "")], S.author && ["author", "লেখক: " + esc(S.author)], S.pub && ["pub", "প্রকাশনী: " + esc(S.pub)], S.rate && ["rate", bn(S.rate) + "★ ও তার বেশি"], (S.min || S.max) && ["pr", `৳${bn(S.min || 0)} – ${S.max ? "৳" + bn(S.max) : "সর্বোচ্চ"}`], S.stock && ["stock", "শুধু স্টকে আছে"], S.disc && ["disc", "ছাড়ের বই"]].filter(Boolean);
    const title = S.q ? `“${esc(S.q)}” এর ফল` : S.cat ? esc(cats.find((c) => c.id === S.cat)?.name || "বই") : VIEWS[view] || "সব বই";
    const sOpt = (v, t) => `<option value="${v}" ${S.sort === v ? "selected" : ""}>${t}</option>`;
    app.innerHTML = `<div class="w"><p class="crumb"><a href="books.html">বইঘর</a> › <span>${title}</span></p><div class="lay"><aside class="side" id="side"><div class="sh2"><h3>ফিল্টার</h3><button class="x" data-f="closef" aria-label="বন্ধ">✕</button></div>
<h4>ক্যাটাগরি</h4><a href="#" class="${S.cat ? "" : "on"}" data-f="cat" data-v="">সব <em>${bn(all.filter(vf).length)}</em></a>${cats.map((c) => `<a href="#" class="${c.id === S.cat ? "on" : ""}" data-f="cat" data-v="${c.id}">${esc(c.name)} <em>${bn(cn(c.id))}</em></a>`).join("")}
<h4>দাম (৳)</h4><div class="prr"><input id="mn" type="number" min="0" placeholder="সর্বনিম্ন" value="${esc(S.min)}"><span>–</span><input id="mx" type="number" min="0" placeholder="সর্বোচ্চ" value="${esc(S.max)}"></div><div class="pre">${[[0, 300], [300, 500], [500, 800], [800, 0]].map(([a, b]) => `<button data-f="pr" data-a="${a || ""}" data-b="${b || ""}">${a && b ? `${bn(a)}–${bn(b)}` : b ? `${bn(b)} পর্যন্ত` : `${bn(a)}+`}</button>`).join("")}</div><button class="btn d sm" data-f="prok">প্রয়োগ করুন</button>
<h4>অন্যান্য</h4><label class="ck"><input type="checkbox" data-f="stock" ${S.stock ? "checked" : ""}> শুধু স্টকে আছে</label><label class="ck"><input type="checkbox" data-f="disc" ${S.disc ? "checked" : ""}> শুধু ছাড়ের বই</label>
${authors.length > 1 ? `<h4>লেখক</h4><select data-f="author"><option value="">সব লেখক</option>${authors.map((a) => `<option ${a === S.author ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>` : ""}${pubs.length ? `<h4>প্রকাশনী</h4><select data-f="pub"><option value="">সব প্রকাশনী</option>${pubs.map((a) => `<option ${a === S.pub ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>` : ""}<h4>রেটিং</h4>${[4, 3].map((n) => `<label class="ck"><input type="radio" name="rt" data-f="rate" value="${n}" ${S.rate === String(n) ? "checked" : ""}> ${stars(n)} ${bn(n)}+</label>`).join("")}<button class="btn o sm" data-f="reset" style="margin-top:14px">সব ফিল্টার মুছুন</button><button class="btn d sm mf" data-f="closef">${bn(l.length)}টি বই দেখুন</button></aside>
<div class="res"><div class="tb"><h2 class="sec">${title}<small>${bn(l.length)}টি বই</small></h2><div class="ctl"><button class="btn o sm fb" data-f="openf">⚙ ফিল্টার${chips.length ? " (" + bn(chips.length) + ")" : ""}</button><select id="so" aria-label="সাজান">${sOpt("", "সাধারণ")}${sOpt("new", "নতুন আগে")}${sOpt("pop", "জনপ্রিয়")}${sOpt("rate", "সেরা রেটিং")}${sOpt("low", "দাম: কম → বেশি")}${sOpt("high", "দাম: বেশি → কম")}${sOpt("disc", "বেশি ছাড়")}</select><span class="lt"><button class="${S.lay === "grid" ? "on" : ""}" data-f="lay" data-v="grid" aria-label="গ্রিড">▦</button><button class="${S.lay === "list" ? "on" : ""}" data-f="lay" data-v="list" aria-label="লিস্ট">☰</button></span></div></div>
${S.author ? authorHead(all, S.author) : ""}${chips.length ? `<div class="chips">${chips.map(([k, t]) => `<span>${t}<button data-f="chip" data-v="${k}" aria-label="সরান">✕</button></span>`).join("")}<button class="clr" data-f="reset">সব মুছুন</button></div>` : ""}
${l.length ? grid(l.slice(0, S.n), S.lay === "list" ? "ls" : "") + `<div class="more"><small>${bn(Math.min(S.n, l.length))} / ${bn(l.length)}টি দেখানো হচ্ছে</small>${l.length > S.n ? '<button class="btn d" data-f="more">আরও দেখুন ↓</button>' : ""}</div>` : `<div class="empty"><h3>${view === "wish" ? "উইশলিস্ট খালি" : "কোনো বই পাওয়া যায়নি"}</h3><p>${view === "wish" ? "বইয়ের কার্ডে ♡ চাপলে এখানে জমা থাকবে।" : "ফিল্টার বদলে বা অন্য নামে খুঁজে দেখুন।"}</p><a class="btn" href="books.html?view=all">সব বই দেখুন</a></div>`}</div></div></div>`;
    $("#so").onchange = (e) => { S.sort = e.target.value; S.n = 12; draw(); };
    $$("[data-f]").forEach((x) => {
      const f = x.dataset.f, v = x.dataset.v;
      if (x.tagName === "INPUT" || x.tagName === "SELECT") { x.onchange = () => { if (f === "author") S.author = x.value; else if (f === "pub") S.pub = x.value; else if (f === "rate") S.rate = x.value; else S[f] = x.checked; S.n = 12; draw(); }; return; }
      x.onclick = (e) => {
        e.preventDefault();
        if (f === "cat") S.cat = v; else if (f === "lay") { S.lay = v; lset(LAY, v); } else if (f === "more") S.n += 12;
        else if (f === "pr") { S.min = x.dataset.a; S.max = x.dataset.b; } else if (f === "prok") { S.min = $("#mn").value; S.max = $("#mx").value; }
        else if (f === "reset") { Object.assign(S, { cat: "", q: "", min: "", max: "", stock: false, disc: false, author: "", pub: "", rate: "" }); }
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

// ---------- ইনভয়েস (প্রিন্ট / PDF হিসেবে সেভ) ----------
async function invoice(o) {
  if (!o) return say("অর্ডার পাওয়া যায়নি");
  const S = await settings().catch(() => ({})), PAY = { cod: "ক্যাশ অন ডেলিভারি", bkash: "bKash", nagad: "Nagad" }, items = o.items || [];
  const sub = o.sub ?? items.reduce((a, i) => a + i.price * i.qty, 0), font = new URL("fonts.css", document.baseURI).href;
  const html = `<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>ইনভয়েস #${esc(o.id.slice(0, 8).toUpperCase())}</title><link rel="stylesheet" href="${font}"><style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:15px/1.6 'SolaimanLipi',sans-serif;color:#111827;margin:0}.hd{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(120deg,#1e1b4b,#4338ca);color:#fff;padding:16px 20px;border-radius:12px}.lg{display:flex;align-items:center;gap:10px;font-size:22px;font-weight:700}.lg i{width:42px;height:42px;border-radius:11px;background:#fff;color:#4338ca;display:grid;place-items:center;font-style:normal;font-size:24px}.lg small{display:block;font-size:12px;font-weight:400;opacity:.85}.hd h2{margin:0;font-size:22px}.mt{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 0}.mt div{border:1px solid #e5e7eb;border-radius:10px;padding:10px 14px}.mt b{display:block;color:#4338ca;margin-bottom:2px}table{width:100%;border-collapse:collapse;margin-top:6px}th,td{padding:8px 10px;border-bottom:1px solid #e5e7eb;text-align:left}th{background:#eef2ff;color:#312e81}td.n,th.n{text-align:right}.tt{margin-left:auto;width:min(320px,100%);margin-top:12px}.tt div{display:flex;justify-content:space-between;padding:4px 0}.tt .g{border-top:2px solid #111827;font-weight:700;font-size:18px;margin-top:4px;padding-top:8px}.ft{margin-top:26px;text-align:center;color:#6b7280;font-size:13px;border-top:1px dashed #cbd5e1;padding-top:10px}.wm{position:fixed;inset:0;display:grid;place-items:center;font-size:150px;font-weight:700;color:#4338ca12;transform:rotate(-24deg);pointer-events:none;z-index:-1}</style></head><body><div class="wm">পল্টন’স</div>
<div class="hd"><div class="lg"><i>প</i><span>পল্টন’স একাডেমি<small>বইঘর — পল্টন স্যারের বই</small></span></div><h2>ইনভয়েস</h2></div>
<div class="mt"><div><b>অর্ডার</b>#${esc(o.id.slice(0, 8).toUpperCase())}<br>তারিখ: ${odate(o.at)}<br>পেমেন্ট: ${PAY[o.pay] || "ক্যাশ অন ডেলিভারি"}${o.trx ? " (TrxID: " + esc(o.trx) + ")" : ""}</div><div><b>প্রাপক</b>${esc(o.name || "")}<br>${dg(esc(o.phone || ""))}<br>${esc(o.address || "")}${o.area ? "<br>এলাকা: " + (o.area === "dhaka" ? "ঢাকা সিটি" : "ঢাকার বাইরে") : ""}</div></div>
<table><tr><th>#</th><th>বই</th><th class="n">দাম</th><th class="n">পরিমাণ</th><th class="n">মোট</th></tr>${items.map((i, n) => `<tr><td>${bn(n + 1)}</td><td>${esc(i.title)}</td><td class="n">৳${bn(i.price)}</td><td class="n">${bn(i.qty)}</td><td class="n">৳${bn(i.price * i.qty)}</td></tr>`).join("")}</table>
<div class="tt"><div><span>সাবটোটাল</span><span>৳${bn(sub)}</span></div>${o.disc ? `<div><span>কুপন ছাড়${o.coupon ? " (" + esc(o.coupon) + ")" : ""}</span><span>− ৳${bn(o.disc)}</span></div>` : ""}<div><span>ডেলিভারি চার্জ</span><span>${o.dl ? "৳" + bn(o.dl) : "ফ্রি"}</span></div><div class="g"><span>সর্বমোট</span><span>৳${bn(o.total)}</span></div></div>
<div class="ft">ধন্যবাদ! ${S.phone ? "যোগাযোগ: " + esc(S.phone) + " · " : ""}পল্টন’স একাডেমি — এটি কম্পিউটার-জেনারেটেড ইনভয়েস।</div></body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.open(); w.document.write(html); w.document.close(); const go = () => { try { w.focus(); w.print(); } catch (e) { /* ignore */ } }; (w.document.fonts ? Promise.race([w.document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve()).then(() => setTimeout(go, 250)); return; }
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;width:0;height:0;border:0"; document.body.append(f); f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close(); setTimeout(() => { f.contentWindow.print(); setTimeout(() => f.remove(), 3000); }, 700);
}

const PAGES = {
  async home() {
    const [all, cats] = await Promise.all([ensure(), cats0()]); catbar(cats, param("cat"));
    if (param("view") === "track") return PAGES.track(cats);
    if (["cat", "q", "view", "sort", "min", "max", "stock", "disc", "author", "pub", "rate"].some((k) => param(k))) return listing(all, cats);
    renderBanners("books", $("#bnr"));
    const top = all.filter((b) => b.is_featured).concat(all).filter((b, i, a) => a.indexOf(b) === i).slice(0, 4);
    const slides = [["t1", "📖", "নতুন সেশনের", "পছন্দের বই <em>এক জায়গায়</em>", "পল্টন স্যারের নিজের লেখা বই — সরাসরি আপনার ঠিকানায়", "books.html?view=all", "সব বই দেখুন"], ["t2", "🚚", "সারা বাংলাদেশে", "<em>ক্যাশ অন</em> ডেলিভারি", "বই হাতে পেয়ে টাকা দিন, ঝামেলা ছাড়াই", "books.html?view=all", "এখনই অর্ডার করুন"], ["t3", "🏷️", "মেগা সেল", "বইয়ে <em>বিশেষ ছাড়</em>", "বাছাই করা বইয়ে আকর্ষণীয় ডিসকাউন্ট — স্টক সীমিত", "books.html?view=offers", "অফার দেখুন"], ["t4", "🎓", "ভর্তি ও চাকরি প্রস্তুতি", "সেরা <em>প্রস্তুতির</em> বই", "BCS, ভার্সিটি ভর্তি ও নার্সিং — সব এক ছাদের নিচে", "books.html?view=all", "বই বাছুন"]];
    const offers = all.filter((b) => off(b)).sort((a, b) => off(b) - off(a)), rec = recent();
    const mx = offers.length ? off(offers[0]) : 0, tile = (c, ic, h, p, href) => `<a class="pt ${c}" href="${href}"><span class="pi">${ic}</span><b>${h}</b><small>${p}</small><i>দেখুন →</i></a>`;
    app.innerHTML = `<section class="dz"><div class="w dzg"><div class="dzm"><div class="dzs">${slides.map((x, i) => { const bk = top[i]; return `<div class="sl ${x[0]} ${i ? "" : "on"}"><span class="o1"></span><span class="o2"></span><span class="o3"></span><div class="st"><span class="tg">${x[2]}</span><h1>${x[3]}</h1><p>${x[4]}</p><a class="btn" href="${x[5]}">${x[6]} →</a></div><div class="sa"><span class="big">${x[1]}</span>${bk ? `<a class="fc" href="book.html?id=${bk.id}"><div class="cv">${cover(bk)}</div></a>` : ""}${i === 2 && mx ? `<span class="bdgc">${bn(mx)}%<small>পর্যন্ত ছাড়</small></span>` : ""}</div></div>`; }).join("")}</div><div class="hd">${slides.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div><button class="ar l" type="button" aria-label="আগে">‹</button><button class="ar r" type="button" aria-label="পরে">›</button></div><div class="dzr">${tile("p1", "🔥", "ফ্ল্যাশ সেল", mx ? bn(mx) + "% পর্যন্ত ছাড়" : "সেরা দামে বই", "books.html?view=offers")}${tile("p2", "⭐", "বেস্ট সেলার", "সবার পছন্দের বই", "books.html?view=best")}</div></div></section>
<div class="w"><div class="perks"><span>🚚 সারা দেশে ডেলিভারি</span><span>💵 ক্যাশ অন ডেলিভারি</span><span>✅ স্যারের নিজের বই</span><span>📞 ফোনে নিশ্চিতকরণ</span><span>🎟️ কুপনে ছাড়</span></div>${cats.length ? `<div class="cgrid">${cats.map((c) => `<a href="books.html?cat=${c.id}"><b>${esc(c.name)}</b><small>${bn(all.filter((b) => b.category_id === c.id).length)}টি বই</small></a>`).join("")}</div>` : ""}${authorStrip(all)}${all.length ? shelf("⚡ ফ্ল্যাশ সেল — বিশেষ ছাড়", offers, "books.html?view=offers", "offer", "flash") + shelf("⭐ ফিচার্ড বই", all.filter((b) => b.is_featured), "books.html?view=all") + shelf("📅 প্রি-অর্ডার", all.filter((b) => b.preorder), "books.html?view=pre") + shelf("🆕 নতুন প্রকাশিত", all.filter((b) => b.is_new), "books.html?view=new") + shelf("🔥 বেস্ট সেলার", all.filter((b) => b.is_best), "books.html?view=best") + shelf("🕘 সম্প্রতি দেখেছেন", rec) +
      cats.map((c) => { const l = all.filter((b) => b.category_id === c.id); return l.length ? shelf(esc(c.name), l, "books.html?cat=" + c.id) : ""; }).join("") + `<h2 class="sec" id="all">সব বই<small>${bn(all.length)}টি</small><a href="books.html?view=all">সবগুলো দেখুন →</a></h2>${grid(all.slice(0, 12))}${all.length > 12 ? '<p class="more"><a class="btn d" href="books.html?view=all">সব বই দেখুন →</a></p>' : ""}` : '<p class="empty">বইয়ের তালিকা শীঘ্রই আসছে।</p>'}</div>`;
    const sl = $$(".dzs .sl"), dd = $$(".hd i"); let k = 0;
    const go = (n) => { k = (n + sl.length) % sl.length; sl.forEach((x, i) => x.classList.toggle("on", i === k)); dd.forEach((x, i) => x.classList.toggle("on", i === k)); };
    const t = setInterval(() => { if (!document.body.contains(sl[0])) return clearInterval(t); go(k + 1); }, 4500);
    $(".ar.l").onclick = () => go(k - 1); $(".ar.r").onclick = () => go(k + 1); dd.forEach((x, i) => x.onclick = () => go(i));
  },
  async track(cats) {
    const [M, S] = await Promise.all([me().catch(() => null), settings().catch(() => ({}))]); catbar(cats || await cats0(), "");
    const local = ls(ORD, []); let mine = [];
    const load = async () => {
      if (!M) return;
      let r = await sb.from("book_orders").select("*,book_order_items(*),book_order_events(status,note,created_at)").order("created_at", { ascending: false }).limit(30).then((x) => x, () => ({}));
      if (r.error) r = await sb.from("book_orders").select("*,book_order_items(*)").order("created_at", { ascending: false }).limit(30).then((x) => x, () => ({}));
      mine = r.data || [];
    };
    await load();
    const PAY = { cod: "ক্যাশ অন ডেলিভারি", bkash: "bKash", nagad: "Nagad" };
    const tl = (o) => {
      if (o.status === "cancelled" || o.status === "returned") return `<p class="tl x">${o.status === "returned" ? "↩️ অর্ডারটি ফেরত হয়েছে" : "❌ এই অর্ডারটি বাতিল হয়েছে"}</p>`;
      const ev = {}; (o.book_order_events || []).forEach((e) => { ev[e.status] = e; });
      return `<ol class="tl">${OSTEPS.map((k, i) => { const on = i <= OSTEPS.indexOf(o.status); return `<li class="${on ? "on" : ""} ${k === o.status ? "cur" : ""}"><i>${on ? "✓" : bn(i + 1)}</i>${OST[k]}${ev[k] ? `<small>${odate(ev[k].created_at)}</small>` : ""}</li>`; }).join("")}</ol>`;
    };
    const oneOrder = (o) => { const items = o.book_order_items || []; return `<div class="ord" data-oid="${o.id}"><div class="oh"><b>অর্ডার #${esc(o.id.slice(0, 8).toUpperCase())}</b><span class="stt ${o.status}">${OST[o.status] || o.status}</span></div><small>${odate(o.created_at)} · ${PAY[o.pay_method] || "ক্যাশ অন ডেলিভারি"} · মোট ৳${bn(o.total)}</small>${tl(o)}${items.length ? `<ul>${items.map((i) => `<li>${esc(i.title)} × ${bn(i.qty)}${i.preorder ? ' <em class="pq2">প্রি-অর্ডার</em>' : ""}</li>`).join("")}</ul>` : ""}<div class="oa"><button class="btn o sm" data-inv="${o.id}">🧾 ইনভয়েস</button>${items.length ? `<button class="btn o sm" data-re="${o.id}">🔁 আবার কিনুন</button>` : ""}${o.status === "pending" ? `<button class="btn o sm dng" data-can="${o.id}">✕ অর্ডার বাতিল</button>` : ""}</div></div>`; };
    const draw = async (q) => {
      const out = $("#tr"); q = q.replace(/[^0-9a-f]/gi, "").toLowerCase(); if (q.length < 4) { out.innerHTML = '<p class="empty">অন্তত ৪টি অক্ষর/সংখ্যা দিন।</p>'; return; }
      const o = mine.find((x) => x.id.replace(/-/g, "").startsWith(q));
      if (o) { out.innerHTML = oneOrder(o); return; }
      const l = local.find((x) => x.id.replace(/-/g, "").startsWith(q));
      out.innerHTML = l ? `<div class="ord"><div class="oh"><b>অর্ডার #${esc(l.id.slice(0, 8).toUpperCase())}</b><span class="stt pending">জমা হয়েছে</span></div><small>${odate(l.at)} · মোট ৳${bn(l.total)}</small><p>আপনার অর্ডারটি আমাদের কাছে পৌঁছেছে। আমরা ফোনে নিশ্চিত করব।${M ? "" : " বর্তমান অবস্থা লাইভ দেখতে লগইন করুন।"}</p><ul>${(l.items || []).map((i) => `<li>${esc(i.title)} × ${bn(i.qty)}</li>`).join("")}</ul><div class="oa"><button class="btn o sm" data-inv="${l.id}">🧾 ইনভয়েস</button>${M ? "" : '<a class="btn d sm" href="login.html?next=books.html%3Fview%3Dtrack">লগইন করুন</a>'}</div></div>` : `<p class="empty">এই নম্বরে কোনো অর্ডার পাওয়া যায়নি।${M ? "" : " অর্ডারের সর্বশেষ অবস্থা দেখতে লগইন করুন।"}${S.phone ? ` অথবা ফোন করুন: ${esc(S.phone)}` : ""}</p>`;
    };
    app.innerHTML = `<div class="w"><p class="crumb"><a href="books.html">বইঘর</a> › <span>অর্ডার ট্র্যাক</span></p><h2 class="sec">📦 অর্ডার ট্র্যাক করুন</h2><form class="trk" id="tf"><input id="tq" placeholder="অর্ডার নম্বর লিখুন (যেমন: A1B2C3D4)" required><button class="btn d">খুঁজুন</button></form><div id="tr"></div>${mine.length ? `<h3 class="sec">আমার সাম্প্রতিক অর্ডার</h3><div id="my">${mine.slice(0, 8).map(oneOrder).join("")}</div>` : local.length ? `<h3 class="sec">এই ডিভাইস থেকে করা অর্ডার</h3>${local.map((l) => `<div class="ord"><div class="oh"><b>#${esc(l.id.slice(0, 8).toUpperCase())}</b><span><button class="btn o sm" data-inv="${l.id}">🧾 ইনভয়েস</button> <button class="btn o sm" data-t="${l.id}">অবস্থা দেখুন</button></span></div><small>${odate(l.at)} · মোট ৳${bn(l.total)}</small></div>`).join("")}` : ""}${M ? "" : '<p class="hint">💡 লগইন করা অ্যাকাউন্ট থেকে অর্ডার করলে এখানে অর্ডারের লাইভ অবস্থা ও টাইমলাইন দেখা যায়।</p>'}</div>`;
    $("#tf").onsubmit = (e) => { e.preventDefault(); draw($("#tq").value); };
    app.onclick = async (e) => {
      const t = e.target.closest("[data-t]"); if (t) { $("#tq").value = t.dataset.t.slice(0, 8); draw(t.dataset.t); scrollTo({ top: 0 }); return; }
      const iv = e.target.closest("[data-inv]"); if (iv) { const o = mine.find((x) => x.id === iv.dataset.inv), l = local.find((x) => x.id === iv.dataset.inv); return invoice(o ? { id: o.id, at: o.created_at, name: o.name, phone: o.phone, address: o.address, area: o.area, pay: o.pay_method, trx: o.trx_id, status: o.status, sub: o.subtotal, dl: o.delivery_charge, disc: o.discount, total: o.total, coupon: o.coupon_code, items: o.book_order_items || [] } : l && { ...l, items: (l.items || []).map((i) => ({ price: i.price || 0, ...i })) }); }
      const re = e.target.closest("[data-re]"); if (re) { const o = mine.find((x) => x.id === re.dataset.re); await ensure(); let n = 0; (o.book_order_items || []).forEach((i) => { const b = CACHE.find((k) => k.id === i.book_id); if (b && can(b)) { add(b, i.qty); n++; } }); say(n ? "কার্টে যোগ হয়েছে" : "বইগুলো এখন পাওয়া যাচ্ছে না"); if (n) location.href = "cart.html"; return; }
      const cn = e.target.closest("[data-can]"); if (cn) { if (!confirm("অর্ডারটি বাতিল করবেন?")) return; const { error } = await sb.rpc("cancel_my_order", { p_order: cn.dataset.can }); if (error) return say(error.message); say("অর্ডার বাতিল হয়েছে"); BP = null; await load(); PAGES.track(cats); }
    };
    const q0 = param("track"); if (q0) { $("#tq").value = q0; draw(q0); }
  },
  async detail() {
    const [{ data: b }, cats, all, S, M] = await Promise.all([sb.from("books").select("*,book_categories(name)").eq("id", param("id")).eq("is_published", true).maybeSingle(), cats0(), ensure(), settings().catch(() => ({})), me().catch(() => null)]);
    catbar(cats, b?.category_id);
    if (!b) { app.innerHTML = '<div class="w empty">বইটি পাওয়া যায়নি। <a class="btn" href="books.html">সব বই</a></div>'; return; }
    if (!CACHE.some((k) => k.id === b.id)) CACHE.push(b);
    document.title = b.title + " | বইঘর";
    const rv = recent().filter((x) => x.id !== b.id); lset(RECENT, [b.id, ...ls(RECENT, []).filter((k) => k !== b.id)].slice(0, 12));
    const pics = [b.cover_url, ...String(b.gallery || "").split(/[\s,]+/)].filter((x, i, a) => url(x) && a.indexOf(x) === i);
    const others = all.filter((x) => x.id !== b.id), byAuthor = b.author ? others.filter((x) => x.author === b.author) : [];
    const rel = others.filter((x) => x.category_id === b.category_id).concat(others.filter((x) => x.category_id !== b.category_id)).slice(0, 10);
    let qty = 1, REV = []; const cn = b.book_categories?.name, link = location.href;
    const loadRev = async () => { REV = await sb.from("book_reviews").select("*").eq("book_id", b.id).order("created_at", { ascending: false }).then((r) => r.data || [], () => []); };
    await loadRev();
    const rows = () => [["লেখক", b.author], ["প্রকাশনী", b.publisher], ["ক্যাটাগরি", cn], ["ভাষা", b.language], ["পৃষ্ঠা", b.pages && bn(b.pages)], ["ISBN", b.isbn], ["প্রকাশ", b.release_date && odate(b.release_date)], ["মূল্য", "৳" + bn(b.price)], ["ছাড়ের মূল্য", off(b) ? "৳" + bn(price(b)) : ""], ["স্টক", b.stock > 0 ? bn(b.stock) + "টি" : b.preorder ? "প্রি-অর্ডার" : "স্টক শেষ"]].filter((r) => r[1]);
    const avg = REV.length ? REV.reduce((a, r) => a + r.rating, 0) / REV.length : 0, rnd = Math.round(avg * 10) / 10;
    const bund = [b, ...(byAuthor.length ? byAuthor : rel).filter((x) => x.stock > 0)].slice(0, 3).filter((x) => x.stock > 0);
    app.innerHTML = `<div class="w"><p class="crumb"><a href="books.html">বইঘর</a> › ${cn ? `<a href="books.html?cat=${b.category_id}">${esc(cn)}</a> › ` : ""}<span>${esc(b.title)}</span></p><div class="det"><div class="gal"><div class="big" id="big">${cover(b)}</div>${pics.length > 1 ? `<div class="th">${pics.map((p, i) => `<img src="${esc(p)}" class="${i ? "" : "on"}" alt="">`).join("")}</div>` : ""}<p class="zh">🔍 জুম করতে ছবির উপর মাউস রাখুন বা ট্যাপ করুন</p>${b.sample_url ? '<button class="btn o smp-b" id="smp">📖 একটু পড়ে দেখুন</button>' : ""}</div>
<div class="dt"><div class="tl2"><h1>${esc(b.title)}</h1><button class="hrt big2 ${wish().includes(b.id) ? "on" : ""}" data-wish="${b.id}" aria-label="উইশলিস্ট">${wish().includes(b.id) ? "♥" : "♡"}</button></div><p class="au">${b.author ? "লেখক: <a href=\"books.html?author=" + encodeURIComponent(b.author) + "\"><b>" + esc(b.author) + "</b></a>" : ""}${b.publisher ? ` · প্রকাশনী: <a href="books.html?pub=${encodeURIComponent(b.publisher)}"><b>${esc(b.publisher)}</b></a>` : ""}${cn ? ` · ক্যাটাগরি: <a href="books.html?cat=${b.category_id}"><b>${esc(cn)}</b></a>` : ""}</p>
<p class="rl">${REV.length ? `${stars(avg)} <b>${bn(rnd)}</b> <a href="#" data-gotab="2">(${bn(REV.length)}টি রিভিউ)</a>` : '<a href="#" data-gotab="2">★ প্রথম রিভিউটি আপনি দিন</a>'}</p><div class="bdg">${b.is_new ? '<span class="nw">নতুন</span>' : ""}${b.is_best ? '<span class="bs">বেস্ট সেলার</span>' : ""}${b.is_featured ? '<span class="ft2">ফিচার্ড</span>' : ""}${b.preorder && b.stock < 1 ? '<span class="pq">প্রি-অর্ডার</span>' : ""}</div>
<div class="pbox"><div class="pr"><b>৳${bn(price(b))}</b>${off(b) ? `<s>৳${bn(b.price)}</s><span class="pc">${bn(off(b))}% ছাড় · সাশ্রয় ৳${bn(b.price - price(b))}</span>` : ""}</div><p>${stock(b)}</p>
${can(b) ? `<div class="qrow"><span class="qty"><button id="mi" aria-label="কমান">−</button><span id="qv">১</span><button id="pl" aria-label="বাড়ান">+</button></span><span class="qt">মোট: <b id="qtot">৳${bn(price(b))}</b></span></div><div class="acts"><button class="btn d" id="ad">${b.stock > 0 ? "🛒 কার্টে যোগ করুন" : "📅 প্রি-অর্ডার করুন"}</button><button class="btn" id="bn">এখনই কিনুন</button></div>` : `<div class="acts"><button class="btn" data-notify="${b.id}">🔔 স্টকে এলে জানান</button></div><p class="hint">স্টক শেষ। নম্বর রেখে যান, বইটি এলে আমরা জানাব।</p>`}
<div class="dbx"><h4>🚚 ডেলিভারি ও পেমেন্ট</h4><ul><li>ঢাকা সিটিতে <b>৳${bn(shipOf(S, "dhaka"))}</b> · ঢাকার বাইরে <b>৳${bn(shipOf(S, "outside"))}</b></li>${FREE(S) ? `<li>৳${bn(FREE(S))} বা তার বেশি কিনলে <b>ফ্রি ডেলিভারি</b></li>` : ""}<li>💵 ক্যাশ অন ডেলিভারি${S.bkash_number ? " · bKash" : ""}${S.nagad_number ? " · Nagad" : ""} চলবে</li><li>🎟️ কুপন থাকলে চেকআউটে ছাড় পাবেন</li><li>↩️ ${esc(S.book_return_note || "বই পাওয়ার সময় ত্রুটি থাকলে সাথে সাথে জানান, আমরা বদলে দেব।")}</li><li>📞 অর্ডারের পর ফোনে নিশ্চিত করা হবে</li></ul></div>
<div class="shr"><span>শেয়ার:</span><a target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(b.title + " " + link)}">WhatsApp</a><a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}">Facebook</a><button id="cp">🔗 লিংক কপি</button></div></div>
${bund.length > 1 ? `<div class="bnd"><h4>📦 একসাথে কিনুন</h4><div class="bi">${bund.map((x, i) => `<label class="bk"><input type="checkbox" data-bk="${x.id}" checked ${i ? "" : "disabled"}><span class="im">${cover(x)}</span><b>${esc(x.title)}</b><em>৳${bn(price(x))}</em></label>`).join('<i class="pl2">+</i>')}</div><div class="bf"><span>মোট: <b id="bt">৳${bn(bund.reduce((a, x) => a + price(x), 0))}</b></span><button class="btn d sm" id="bb">🛒 সবগুলো কার্টে নিন</button></div></div>` : ""}
<div class="tabs"><div class="tbh"><button class="on" data-tab="0">বিবরণ</button><button data-tab="1">বিস্তারিত তথ্য</button><button data-tab="2">রিভিউ (${bn(REV.length)})</button></div>
<div class="tp info on">${b.description ? esc(b.description) : "এই বইয়ের বিবরণ শীঘ্রই যোগ করা হবে।"}</div>
<div class="tp info"><table class="spec">${rows().map((r) => `<tr><th>${r[0]}</th><td>${esc(r[1])}</td></tr>`).join("")}</table>${b.details ? `<div class="dd">${esc(b.details)}</div>` : ""}</div>
<div class="tp info" id="rvp"></div></div></div></div>${shelf("✍️ এই লেখকের আরও বই", byAuthor, b.author ? "books.html?author=" + encodeURIComponent(b.author) : "")}${shelf("📚 সম্পর্কিত বই", rel.filter((x) => !byAuthor.includes(x)))}${shelf("🕘 সম্প্রতি দেখেছেন", rv)}</div>`;
    const drawRev = () => {
      const mineR = M ? REV.find((r) => r.user_id === M.user.id) : null, cnt = [5, 4, 3, 2, 1].map((n) => REV.filter((r) => r.rating === n).length);
      $("#rvp").innerHTML = `<div class="rvh">${REV.length ? `<div class="rsum"><b>${bn(rnd)}</b>${stars(avg)}<small>${bn(REV.length)}টি রিভিউ</small></div><div class="rbar">${cnt.map((c, i) => `<div><span>${bn(5 - i)}★</span><i><u style="width:${REV.length ? Math.round((c / REV.length) * 100) : 0}%"></u></i><em>${bn(c)}</em></div>`).join("")}</div>` : '<div class="rsum"><small>এখনো কোনো রিভিউ নেই।</small></div>'}</div>
${M ? `<form class="rvf" id="rf"><h4>${mineR ? "আপনার রিভিউ বদলান" : "আপনার মতামত দিন"}</h4><div class="rin" id="rin">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-r="${n}" class="${mineR && n <= mineR.rating ? "on" : ""}" aria-label="${n} তারা">★</button>`).join("")}</div><textarea id="rb" rows="3" maxlength="1500" placeholder="বইটি কেমন লাগল? (ঐচ্ছিক)">${esc(mineR?.body || "")}</textarea><button class="btn d sm">${mineR ? "আপডেট করুন" : "রিভিউ জমা দিন"}</button></form>` : `<p class="hint">রিভিউ দিতে <a href="login.html?next=${encodeURIComponent("book.html?id=" + b.id)}"><b>লগইন করুন</b></a></p>`}
<div class="rls">${REV.filter((r) => r.is_approved !== false).map((r) => `<div class="rv1"><div class="rh"><span class="avt">${esc((r.name || "প")[0])}</span><div><b>${esc(r.name || "পাঠক")}</b>${r.verified ? ' <em class="vf">✔ ক্রেতা</em>' : ""}<small>${odate(r.created_at)}</small></div>${stars(r.rating)}</div>${r.body ? `<p>${esc(r.body)}</p>` : ""}</div>`).join("")}</div>`;
      let rate = mineR ? mineR.rating : 0; const f = $("#rf");
      if (f) { $("#rin").onclick = (e) => { const x = e.target.closest("[data-r]"); if (!x) return; rate = +x.dataset.r; $$("#rin button").forEach((k) => k.classList.toggle("on", +k.dataset.r <= rate)); };
        f.onsubmit = async (e) => { e.preventDefault(); if (!rate) return say("তারা দিয়ে রেটিং দিন"); const { error } = await sb.from("book_reviews").upsert({ book_id: b.id, user_id: M.user.id, rating: rate, body: $("#rb").value, name: M.profile.full_name || null }, { onConflict: "book_id,user_id" }); if (error) return say("রিভিউ জমা হয়নি"); say("ধন্যবাদ! রিভিউ জমা হয়েছে"); await loadRev(); drawRev(); }; }
    };
    drawRev();
    const gt = (n) => { $$("[data-tab]").forEach((x) => x.classList.toggle("on", +x.dataset.tab === n)); $$(".tp").forEach((p, i) => p.classList.toggle("on", i === n)); };
    $$("[data-tab]").forEach((t) => t.onclick = () => gt(+t.dataset.tab));
    $$("[data-gotab]").forEach((t) => t.onclick = (e) => { e.preventDefault(); gt(+t.dataset.gotab); $(".tabs").scrollIntoView({ behavior: "smooth" }); });
    $$(".th img").forEach((i) => i.onclick = () => { $("#big").innerHTML = `<img src="${i.src}" alt="">`; $$(".th img").forEach((x) => x.classList.toggle("on", x === i)); });
    const big = $("#big");
    big.onmousemove = (e) => { const im = big.querySelector("img"); if (!im || matchMedia("(hover:none)").matches) return; const r = big.getBoundingClientRect(); im.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; im.style.transform = "scale(2)"; };
    big.onmouseleave = () => { const im = big.querySelector("img"); if (im) im.style.transform = ""; };
    big.onclick = () => { const im = big.querySelector("img"); if (!im) return; const lb = $("#lb"); lb.innerHTML = `<img src="${im.src}" alt=""><button aria-label="বন্ধ">✕</button>`; lb.hidden = false; lb.onclick = () => (lb.hidden = true); };
    if ($("#smp")) $("#smp").onclick = () => sampleView(b);
    $("#cp").onclick = async () => { try { if (navigator.share) await navigator.share({ title: b.title, url: link }); else { await navigator.clipboard.writeText(link); say("লিংক কপি হয়েছে"); } } catch (e) { say("লিংক: " + link); } };
    if ($("#bb")) { const bt = () => { const ids = $$("[data-bk]:checked").map((x) => x.dataset.bk); $("#bt").textContent = "৳" + bn(bund.filter((x) => ids.includes(x.id)).reduce((a, x) => a + price(x), 0)); return ids; }; $$("[data-bk]").forEach((x) => x.onchange = bt); $("#bb").onclick = () => { bt().forEach((id) => add(CACHE.find((k) => k.id === id) || b, 1)); say("কার্টে যোগ হয়েছে"); drawer(); }; }
    if (can(b)) {
      const set = (n) => { qty = Math.max(1, Math.min(maxq(b), n)); $("#qv").textContent = bn(qty); $("#qtot").textContent = "৳" + bn(price(b) * qty); };
      $("#mi").onclick = () => set(qty - 1); $("#pl").onclick = () => set(qty + 1);
      $("#ad").onclick = () => { add(b, qty); say("কার্টে যোগ হয়েছে"); drawer(); };
      $("#bn").onclick = () => { add(b, qty); location.href = "checkout.html"; };
    }
  },
  async cart() {
    cats0().then((c) => catbar(c));
    const c = cart(), [all, S] = await Promise.all([c.length ? ensure() : [], settings().catch(() => ({}))]);
    const rows = c.map((i) => ({ ...i, b: all.find((x) => x.id === i.id) })).filter((r) => r.b);
    if (rows.length !== c.length) saveCart(rows.map(({ id, qty }) => ({ id, qty })));
    const emptyView = () => { app.innerHTML = '<div class="w empty"><h2>🛒 আপনার কার্ট খালি</h2><p>পছন্দের বই বেছে কার্টে যোগ করুন।</p><a class="btn" href="books.html">বই দেখুন</a> <a class="btn o" href="books.html?view=wish">♡ উইশলিস্ট</a></div>'; };
    if (!rows.length) return emptyView();
    const subOf = () => rows.reduce((a, r) => a + price(r.b) * r.qty, 0);
    await revalidate(subOf());
    const draw = () => {
      if (!rows.length) return emptyView();
      const sub = subOf();
      app.innerHTML = `<div class="w"><h2 class="sec">🛒 শপিং কার্ট<small>${bn(rows.length)}টি বই</small></h2><div class="cl"><div>${rows.map((r, i) => `<div class="ci">${url(r.b.cover_url) ? `<img src="${esc(r.b.cover_url)}" alt="">` : '<span class="ph"></span>'}<div class="m"><a href="book.html?id=${r.id}"><b>${esc(r.b.title)}</b></a><small>${esc(r.b.author || "")}</small><div class="pr"><b>৳${bn(price(r.b))}</b>${off(r.b) ? `<s>৳${bn(r.b.price)}</s>` : ""}</div>${r.b.stock < 1 && r.b.preorder ? '<small class="pre">📅 প্রি-অর্ডার — স্টকে এলে পাঠানো হবে</small>' : ""}${r.qty >= maxq(r.b) ? `<small class="warn">সর্বোচ্চ ${bn(maxq(r.b))}টি</small>` : ""}<div class="la"><button data-w="${i}">♡ পরে কিনব</button><button data-x="${i}">🗑 সরান</button></div></div><div class="rt"><span class="qty"><button data-m="${i}" aria-label="কমান">−</button><span>${bn(r.qty)}</span><button data-p="${i}" aria-label="বাড়ান">+</button></span><b>৳${bn(price(r.b) * r.qty)}</b></div></div>`).join("")}</div>
<aside class="sum"><h3 style="margin:0 0 8px">অর্ডার সারাংশ</h3>${areaBox(S)}${couponBox(sub)}${sumRows(sub, S)}<a class="btn d" style="display:block;text-align:center;margin-top:12px" href="checkout.html">চেকআউটে যান →</a><a class="btn o" style="display:block;text-align:center;margin-top:8px" href="books.html">আরও বই কিনুন</a></aside></div></div>`;
      $$("[data-m]").forEach((x) => x.onclick = () => { const r = rows[x.dataset.m]; r.qty = Math.max(1, r.qty - 1); sync(); });
      $$("[data-p]").forEach((x) => x.onclick = () => { const r = rows[x.dataset.p]; r.qty = Math.min(maxq(r.b), r.qty + 1); sync(); });
      $$("[data-x]").forEach((x) => x.onclick = () => { rows.splice(x.dataset.x, 1); sync(); });
      $$("[data-w]").forEach((x) => x.onclick = () => { const r = rows.splice(x.dataset.w, 1)[0]; const w = wish(); if (!w.includes(r.id)) lset(WISH, [...w, r.id]); say("উইশলিস্টে রাখা হয়েছে"); sync(); });
      $$("[name=ar]").forEach((x) => x.onchange = () => { lset(AREA, x.value); draw(); });
      const ca = $("[data-ca]"); if (ca) { const go = async () => { const code = $("#cpi").value.trim(); if (!code) return; const r = await checkCoupon(code, sub); if (!r.ok) return say(r.message); lset(CPN, { ...r, code: code.toUpperCase() }); say(r.message); draw(); }; ca.onclick = go; $("#cpi").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } }; }
      const cx = $("[data-cx]"); if (cx) cx.onclick = () => { lset(CPN, null); draw(); };
    };
    const sync = async () => { saveCart(rows.map(({ id, qty }) => ({ id, qty }))); await revalidate(subOf()); draw(); };
    draw();
  },
  async checkout() {
    cats0().then((c) => catbar(c));
    const c = cart(), [all, S] = await Promise.all([c.length ? ensure() : [], settings().catch(() => ({}))]);
    const rows = c.map((i) => ({ ...i, b: all.find((x) => x.id === i.id) })).filter((r) => r.b);
    if (!rows.length) { app.innerHTML = '<div class="w empty"><h2>কার্ট খালি</h2><a class="btn" href="books.html">বই দেখুন</a></div>'; return; }
    const M = await me().catch(() => null), p = M?.profile || {}, sv = ls(CUST, {}), sub = rows.reduce((a, r) => a + price(r.b) * r.qty, 0), bk = (S.bkash_number || "").trim(), ng = (S.nagad_number || "").trim();
    await revalidate(sub);
    const PAYS = [["cod", "💵 ক্যাশ অন ডেলিভারি", "বই হাতে পেয়ে টাকা দিন"], ...(bk ? [["bkash", "📲 bKash (আগাম পেমেন্ট)", `Send Money করুন: <b>${esc(bk)}</b>, তারপর TrxID দিন`]] : []), ...(ng ? [["nagad", "📱 Nagad (আগাম পেমেন্ট)", `Send Money করুন: <b>${esc(ng)}</b>, তারপর TrxID দিন`]] : [])];
    const draw = () => {
      const pay = ($("[name=pay]:checked") || {}).value || "cod";
      app.innerHTML = `<div class="w"><p class="crumb"><a href="cart.html">কার্ট</a> › <span>চেকআউট</span></p><h2 class="sec">চেকআউট</h2><form class="cl fm" id="of"><div><h4>📍 ডেলিভারির তথ্য</h4><label for="n">আপনার নাম *</label><input id="n" required autocomplete="name" value="${esc(sv.n || p.full_name || "")}"><label for="ph">মোবাইল নম্বর *</label><input id="ph" required inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" value="${esc(sv.ph || p.phone || "")}"><label for="ad">ডেলিভারি ঠিকানা *</label><textarea id="ad" rows="3" required autocomplete="street-address" placeholder="বাসা/রোড, থানা, জেলা">${esc(sv.ad || p.address || "")}</textarea><label for="nt">নোট (ঐচ্ছিক)</label><input id="nt">
<h4 style="margin-top:18px">💳 পেমেন্ট পদ্ধতি</h4><div class="pms">${PAYS.map(([k, t, d]) => `<label class="pm ${k === pay ? "on" : ""}"><input type="radio" name="pay" value="${k}" ${k === pay ? "checked" : ""}><span><b>${t}</b><small>${d}</small></span></label>`).join("")}</div><div id="bkx" ${pay === "cod" ? "hidden" : ""}><label for="tx">TrxID *</label><input id="tx" placeholder="যেমন: 9AB3CD4EFG" ${pay === "cod" ? "" : "required"}></div>
<label class="ck" style="margin-top:14px"><input type="checkbox" id="sv" checked> পরের বারের জন্য আমার তথ্য এই ডিভাইসে সেভ রাখুন</label></div>
<aside class="sum"><h3 style="margin:0 0 8px">অর্ডার সারাংশ</h3>${rows.map((r) => `<div class="r"><span>${esc(r.b.title)} × ${bn(r.qty)}</span><b>৳${bn(price(r.b) * r.qty)}</b></div>`).join("")}${areaBox(S)}${couponBox(sub)}${sumRows(sub, S)}<button class="btn d" style="width:100%;margin-top:12px" id="go">অর্ডার নিশ্চিত করুন</button><p class="hint">অর্ডারের পর আমরা ফোনে নিশ্চিত করব।</p></aside></form></div>`;
      $$("[name=pay]").forEach((r) => r.onchange = () => { const keep = ["n", "ph", "ad", "nt"].map((k) => $("#" + k).value); sv.n = keep[0]; sv.ph = keep[1]; sv.ad = keep[2]; draw(); $("#nt").value = keep[3]; });
      $$("[name=ar]").forEach((x) => x.onchange = () => { sv.n = $("#n").value; sv.ph = $("#ph").value; sv.ad = $("#ad").value; lset(AREA, x.value); draw(); });
      const ca = $("[data-ca]"); if (ca) ca.onclick = async () => { const code = $("#cpi").value.trim(); if (!code) return; const r = await checkCoupon(code, sub); if (!r.ok) return say(r.message); lset(CPN, { ...r, code: code.toUpperCase() }); say(r.message); sv.n = $("#n").value; sv.ph = $("#ph").value; sv.ad = $("#ad").value; draw(); };
      const cx = $("[data-cx]"); if (cx) cx.onclick = () => { lset(CPN, null); sv.n = $("#n").value; sv.ph = $("#ph").value; sv.ad = $("#ad").value; draw(); };
      $("#of").onsubmit = submit;
    };
    const submit = async (e) => {
      e.preventDefault(); const go = $("#go");
      const ph = normPhone($("#ph").value);
      if (!/^01\d{9}$/.test(ph)) { $("#ph").focus(); return say("সঠিক মোবাইল নম্বর দিন (১১ অঙ্ক, 01 দিয়ে শুরু)"); }
      const pay = ($("[name=pay]:checked") || {}).value || "cod", tx = $("#tx") ? $("#tx").value.trim() : "", ar = area(), cp = coupon(), k = calc(sub, S);
      go.disabled = true; go.textContent = "অর্ডার হচ্ছে...";
      const items = rows.map((r) => ({ id: r.id, qty: r.qty })), base = { p_name: $("#n").value, p_phone: ph, p_address: $("#ad").value, p_note: $("#nt").value.trim(), p_items: items };
      let { data, error } = await sb.rpc("place_order", { ...base, p_area: ar, p_coupon: cp && cp.ok ? cp.code : null, p_pay: pay, p_trx: tx || null });
      if (error && /place_order|schema cache|Could not find/i.test(error.message) && !(cp && cp.ok)) { // update-15.sql চালানো হয়নি: পুরোনো পদ্ধতিতে অর্ডার
        ({ data, error } = await sb.rpc("place_order", { ...base, p_note: ((pay !== "cod" ? `[${pay}, TrxID: ${tx}] ` : "[ক্যাশ অন ডেলিভারি] ") + base.p_note).trim() }));
      }
      if (error) { go.disabled = false; go.textContent = "অর্ডার নিশ্চিত করুন"; return say(error.message); }
      if ($("#sv").checked) lset(CUST, { n: $("#n").value, ph, ad: $("#ad").value }); else lset(CUST, {});
      const id = String(data), o = { id, at: new Date().toISOString(), name: $("#n").value, phone: ph, address: $("#ad").value, area: ar, pay, trx: tx, status: "pending", sub, dl: k.dl, disc: k.disc, coupon: cp && cp.ok ? cp.code : "", total: k.total, items: rows.map((r) => ({ title: r.b.title, qty: r.qty, price: price(r.b), book_id: r.id })) };
      lset(ORD, [o, ...ls(ORD, [])].slice(0, 20)); lset(CPN, null);
      saveCart([]); scrollTo({ top: 0 }); window.__lastOrder = o;
      app.innerHTML = `<div class="w"><div class="ok"><div class="tick">✓</div><h2>অর্ডার সফলভাবে হয়েছে!</h2><p>ধন্যবাদ, ${esc(o.name)}। আপনার অর্ডার নম্বর:</p><div class="onum">${esc(id.slice(0, 8).toUpperCase())}</div><div class="sm2"><div class="r"><span>পেমেন্ট</span><b>${pay === "cod" ? "ক্যাশ অন ডেলিভারি" : (pay === "bkash" ? "bKash" : "Nagad") + " (যাচাইয়ের অপেক্ষায়)"}</b></div><div class="r"><span>এলাকা</span><b>${ar === "dhaka" ? "ঢাকা সিটি" : "ঢাকার বাইরে"}</b></div><div class="r"><span>মোবাইল</span><b>${dg(ph)}</b></div><div class="r"><span>ঠিকানা</span><b>${esc(o.address)}</b></div>${o.items.map((i) => `<div class="r"><span>${esc(i.title)} × ${bn(i.qty)}</span><b>৳${bn(i.price * i.qty)}</b></div>`).join("")}${o.disc ? `<div class="r dc"><span>কুপন ছাড় (${esc(o.coupon)})</span><b>− ৳${bn(o.disc)}</b></div>` : ""}<div class="r"><span>ডেলিভারি</span><b>${o.dl ? "৳" + bn(o.dl) : "ফ্রি"}</b></div><div class="r t"><span>মোট</span><b>৳${bn(o.total)}</b></div></div><p>আমরা শীঘ্রই ফোনে আপনার অর্ডার নিশ্চিত করব। অর্ডার নম্বরটি সংরক্ষণ করুন।</p><div class="acts" style="justify-content:center"><a class="btn d" href="books.html?view=track&track=${id.slice(0, 8)}">📦 অর্ডার ট্র্যাক করুন</a><button class="btn o" id="inv">🧾 ইনভয়েস / প্রিন্ট</button><a class="btn" href="books.html">আরও বই দেখুন</a></div></div></div>`;
      $("#inv").onclick = () => invoice(o);
    };
    draw();
  },
};
badge();
PAGES[document.body.dataset.page]().catch((e) => { console.error(e); app.innerHTML = `<div class="w empty">লোড করা যায়নি: ${esc(e.message || "")}<br><small>Supabase-এ setup.sql চালানো হয়েছে কিনা দেখুন।</small></div>`; });
