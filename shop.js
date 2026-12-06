// বইয়ের দোকান: হোম, বিস্তারিত, কার্ট, চেকআউট
const CART = "pa_cart", app = $("#app");
const cart = () => { try { return JSON.parse(localStorage.getItem(CART)) || []; } catch (e) { return []; } };
const saveCart = (c) => { try { localStorage.setItem(CART, JSON.stringify(c)); } catch (e) { /* ব্যক্তিগত মোড */ } badge(); };
const badge = () => { $("#cc").textContent = bn(cart().reduce((a, x) => a + x.qty, 0)); };
const price = (b) => (b.discount_price != null && +b.discount_price < +b.price ? +b.discount_price : +b.price);
const off = (b) => (price(b) < +b.price ? Math.round((1 - price(b) / +b.price) * 100) : 0);
const stock = (b) => (b.stock > 0 ? `<span class="st in">স্টকে আছে${b.stock < 6 ? " (মাত্র " + bn(b.stock) + "টি)" : ""}</span>` : '<span class="st out">স্টক শেষ</span>');
const cover = (b) => (url(b.cover_url) ? `<img src="${esc(b.cover_url)}" alt="${esc(b.title)}" loading="lazy">` : esc((b.title || "?")[0]));
const say = (m) => { const t = document.createElement("div"); t.className = "tt"; t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), 2200); };
const card = (b) => `<a class="bc" href="book.html?id=${b.id}">${off(b) ? `<span class="tg">${bn(off(b))}% ছাড়</span>` : ""}<div class="cv">${cover(b)}</div><div class="bd"><b>${esc(b.title)}</b><small>${esc(b.author || "")}</small><div class="pr"><b>৳${bn(price(b))}</b>${off(b) ? `<s>৳${bn(b.price)}</s>` : ""}</div>${stock(b)}<span class="btn">বিস্তারিত দেখুন</span></div></a>`;
const grid = (l) => (l.length ? `<div class="bg">${l.map(card).join("")}</div>` : '<p class="empty">এই অংশে এখনো কোনো বই নেই।</p>');
const add = (b, qty) => { const c = cart(), x = c.find((i) => i.id === b.id); if (x) x.qty = Math.min(b.stock, x.qty + qty); else c.push({ id: b.id, qty: Math.min(b.stock, qty) }); saveCart(c); };

async function books() { const { data, error } = await sb.from("books").select("*").eq("is_published", true).order("sort_order").order("created_at", { ascending: false }); if (error) throw error; return data || []; }

const PAGES = {
  async home() {
    const [all, cats] = await Promise.all([books(), sb.from("book_categories").select("*").order("sort_order").then((r) => r.data || [])]);
    const cat = param("cat"), qs = (param("q") || "").toLowerCase();
    $("#sf input").value = param("q") || "";
    if (cat || qs) {
      const l = all.filter((b) => (!cat || b.category_id === cat) && (!qs || `${b.title} ${b.author || ""}`.toLowerCase().includes(qs)));
      app.innerHTML = `<div class="w"><div class="cats"><a href="books.html">সব বই</a>${cats.map((c) => `<a class="${c.id === cat ? "on" : ""}" href="books.html?cat=${c.id}">${esc(c.name)}</a>`).join("")}</div><h2 class="sec">${qs ? "খোঁজার ফল" : esc(cats.find((c) => c.id === cat)?.name || "বই")}<small>${bn(l.length)}টি বই</small></h2>${grid(l)}</div>`;
      return;
    }
    const sec = (t, l) => (l.length ? `<h2 class="sec">${t}</h2>${grid(l.slice(0, 8))}` : "");
    app.innerHTML = `<section class="hero"><div class="w"><h1>পড়াশোনার সঙ্গী, <em>পছন্দের বই</em> এক জায়গায়</h1><p>পল্টন স্যারের নিজের লেখা বই। সরাসরি আপনার ঠিকানায়।</p><a class="btn" href="#all">বই দেখুন ↓</a></div></section>
<div class="w"><div class="cats">${cats.map((c) => `<a href="books.html?cat=${c.id}">${esc(c.name)}</a>`).join("")}</div>${all.length ? sec("⭐ ফিচার্ড বই", all.filter((b) => b.is_featured)) + sec("🆕 নতুন প্রকাশিত বই", all.filter((b) => b.is_new)) + sec("🔥 জনপ্রিয় বই", all.filter((b) => b.is_best)) + sec("🏷️ বিশেষ অফার", all.filter((b) => off(b))) +
      cats.map((c) => sec(esc(c.name), all.filter((b) => b.category_id === c.id))).join("") + `<h2 class="sec" id="all">সব বই</h2>${grid(all)}` : '<p class="empty">বইয়ের তালিকা শীঘ্রই আসছে।</p>'}</div>`;
  },
  async detail() {
    const { data: b } = await sb.from("books").select("*,book_categories(name)").eq("id", param("id")).eq("is_published", true).maybeSingle();
    if (!b) { app.innerHTML = '<div class="w empty">বইটি পাওয়া যায়নি। <a class="btn" href="books.html">সব বই</a></div>'; return; }
    document.title = b.title + " | বইঘর";
    const pics = [b.cover_url, ...String(b.gallery || "").split(/[\s,]+/)].filter((x) => url(x));
    let qty = 1;
    app.innerHTML = `<div class="w"><p><a href="books.html">← সব বই</a></p><div class="det"><div class="gal"><div class="big" id="big">${cover(b)}</div>${pics.length > 1 ? `<div class="th">${pics.map((p, i) => `<img src="${esc(p)}" class="${i ? "" : "on"}" alt="">`).join("")}</div>` : ""}</div>
<div><small>${esc(b.book_categories?.name || "")}</small><h1>${esc(b.title)}</h1><p>${b.author ? "লেখক: <b>" + esc(b.author) + "</b>" : ""}</p><div class="pr"><b>৳${bn(price(b))}</b>${off(b) ? `<s>৳${bn(b.price)}</s><span class="tg" style="position:static;background:#dc2626;color:#fff;border-radius:99px;padding:1px 10px">${bn(off(b))}% ছাড়</span>` : ""}</div><p>${stock(b)}</p>
${b.stock > 0 ? `<p><span class="qty"><button id="mi">−</button><span id="qv">১</span><button id="pl">+</button></span></p><p style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn d" id="ad">🛒 কার্টে যোগ করুন</button><button class="btn" id="bn">এখনই কিনুন</button></p>` : ""}
${b.description ? `<div class="info"><b>বিবরণ</b>\n${esc(b.description)}</div>` : ""}${b.details ? `<div class="info"><b>বইয়ের তথ্য</b>\n${esc(b.details)}</div>` : ""}</div></div></div>`;
    $$(".th img").forEach((i) => i.onclick = () => { $("#big").innerHTML = `<img src="${i.src}" alt="">`; $$(".th img").forEach((x) => x.classList.toggle("on", x === i)); });
    if (b.stock > 0) {
      const set = (n) => { qty = Math.max(1, Math.min(b.stock, n)); $("#qv").textContent = bn(qty); };
      $("#mi").onclick = () => set(qty - 1); $("#pl").onclick = () => set(qty + 1);
      $("#ad").onclick = () => { add(b, qty); say("কার্টে যোগ হয়েছে"); };
      $("#bn").onclick = () => { add(b, qty); location.href = "checkout.html"; };
    }
  },
  async cart() {
    const c = cart(), all = c.length ? await books() : [];
    const rows = c.map((i) => ({ ...i, b: all.find((x) => x.id === i.id) })).filter((r) => r.b);
    if (rows.length !== c.length) saveCart(rows.map(({ id, qty }) => ({ id, qty })));
    if (!rows.length) { app.innerHTML = '<div class="w empty"><h2>আপনার কার্ট খালি</h2><a class="btn" href="books.html">বই দেখুন</a></div>'; return; }
    const draw = () => {
      const sub = rows.reduce((a, r) => a + price(r.b) * r.qty, 0);
      app.innerHTML = `<div class="w"><h2 class="sec">🛒 শপিং কার্ট</h2><div class="cl"><div>${rows.map((r, i) => `<div class="ci">${url(r.b.cover_url) ? `<img src="${esc(r.b.cover_url)}" alt="">` : '<span class="ph"></span>'}<div class="m"><b>${esc(r.b.title)}</b><div class="pr"><b>৳${bn(price(r.b))}</b></div>${r.qty > r.b.stock ? '<small style="color:#dc2626">স্টকে কম আছে</small>' : ""}</div><span class="qty"><button data-m="${i}">−</button><span>${bn(r.qty)}</span><button data-p="${i}">+</button></span><button class="btn o" data-x="${i}" aria-label="সরান">✕</button></div>`).join("")}</div>
<aside class="sum"><h3 style="margin:0 0 8px">অর্ডার সারাংশ</h3><div class="r"><span>বইয়ের দাম</span><b>৳${bn(sub)}</b></div><div class="r"><span>ডেলিভারি চার্জ</span><span>চেকআউটে দেখুন</span></div><a class="btn d" style="display:block;text-align:center;margin-top:12px" href="checkout.html">চেকআউটে যান →</a></aside></div></div>`;
      $$("[data-m]").forEach((x) => x.onclick = () => { const r = rows[x.dataset.m]; r.qty = Math.max(1, r.qty - 1); sync(); });
      $$("[data-p]").forEach((x) => x.onclick = () => { const r = rows[x.dataset.p]; r.qty = Math.min(r.b.stock, r.qty + 1); sync(); });
      $$("[data-x]").forEach((x) => x.onclick = () => { rows.splice(x.dataset.x, 1); sync(); if (!rows.length) PAGES.cart(); });
    };
    const sync = () => { saveCart(rows.map(({ id, qty }) => ({ id, qty }))); if (rows.length) draw(); };
    draw();
  },
  async checkout() {
    const c = cart(), all = c.length ? await books() : [], S = await settings(), ship = /^\d+$/.test(S.book_delivery_charge || "") ? +S.book_delivery_charge : 60;
    const rows = c.map((i) => ({ ...i, b: all.find((x) => x.id === i.id) })).filter((r) => r.b);
    if (!rows.length) { app.innerHTML = '<div class="w empty"><h2>কার্ট খালি</h2><a class="btn" href="books.html">বই দেখুন</a></div>'; return; }
    const M = await me().catch(() => null), p = M?.profile || {}, sub = rows.reduce((a, r) => a + price(r.b) * r.qty, 0);
    app.innerHTML = `<div class="w"><h2 class="sec">চেকআউট</h2><form class="cl fm" id="of"><div><label for="n">আপনার নাম *</label><input id="n" required value="${esc(p.full_name || "")}"><label for="ph">মোবাইল নম্বর *</label><input id="ph" required inputmode="tel" value="${esc(p.phone || "")}"><label for="ad">ডেলিভারি ঠিকানা *</label><textarea id="ad" rows="3" required>${esc(p.address || "")}</textarea><label for="nt">নোট (ঐচ্ছিক)</label><input id="nt"><p>💵 ক্যাশ অন ডেলিভারি। অর্ডারের পর আমরা ফোনে নিশ্চিত করব।</p></div>
<aside class="sum"><h3 style="margin:0 0 8px">অর্ডার সারাংশ</h3>${rows.map((r) => `<div class="r"><span>${esc(r.b.title)} × ${bn(r.qty)}</span><b>৳${bn(price(r.b) * r.qty)}</b></div>`).join("")}<div class="r"><span>ডেলিভারি চার্জ</span><b>৳${bn(ship)}</b></div><div class="r t"><span>মোট</span><span>৳${bn(sub + ship)}</span></div><button class="btn d" style="width:100%;margin-top:12px" id="go">অর্ডার নিশ্চিত করুন</button></aside></form></div>`;
    $("#of").onsubmit = async (e) => {
      e.preventDefault(); const go = $("#go"); go.disabled = true; go.textContent = "অর্ডার হচ্ছে...";
      const { data, error } = await sb.rpc("place_order", { p_name: $("#n").value, p_phone: $("#ph").value, p_address: $("#ad").value, p_note: $("#nt").value, p_items: rows.map((r) => ({ id: r.id, qty: r.qty })) });
      if (error) { go.disabled = false; go.textContent = "অর্ডার নিশ্চিত করুন"; return say(error.message); }
      saveCart([]); app.innerHTML = `<div class="w"><div class="ok"><h2>✅ অর্ডার হয়েছে</h2><p>অর্ডার নম্বর: <b>${esc(String(data).slice(0, 8).toUpperCase())}</b></p><p>আমরা শীঘ্রই আপনার সাথে যোগাযোগ করব।</p><a class="btn" href="books.html">আরও বই দেখুন</a></div></div>`;
    };
  },
};
badge();
PAGES[document.body.dataset.page]().catch((e) => { console.error(e); app.innerHTML = `<div class="w empty">লোড করা যায়নি: ${esc(e.message || "")}<br><small>Supabase-এ setup.sql চালানো হয়েছে কিনা দেখুন।</small></div>`; });
