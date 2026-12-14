// বইয়ের দোকান: বই, ক্যাটাগরি, অর্ডার, কুপন, রিভিউ, ডেলিভারি সেটিং
const STORE_NAV = [["books", "📚 বই"], ["bookcats", "🗂 ক্যাটাগরি"], ["orders", "📦 অর্ডার"], ["bookcoupons", "🎟️ কুপন"], ["bookreviews", "⭐ রিভিউ ও নোটিফাই"], ["booksettings", "⚙️ ডেলিভারি/পেমেন্ট"]];
const storeNav = () => { const cur = location.hash.slice(1), box = document.createElement("div"); box.className = "chips"; box.style.marginBottom = "12px"; box.innerHTML = STORE_NAV.map(([k, l]) => `<a class="pill ${k === cur ? "on" : ""}" href="#${k}">${l}</a>`).join(""); const pn = pane(); pn.insertBefore(box, pn.firstChild); };
const wrap = (fn) => async () => { const t = turn; await fn(); if (t === turn) storeNav(); };
V.bookcats = wrap(() => crud({ table: "book_categories", title: "বইয়ের ক্যাটাগরি", name: "name", order: "sort_order", asc: true, fields: [["name", "ক্যাটাগরির নাম *"], ["sort_order", "ক্রম", "number"]], prepare: (o) => ({ ...o, sort_order: o.sort_order ?? 0 }) }));

V.books = wrap(async () => {
  const cats = await q(sb.from("book_categories").select("id,name").order("sort_order"));
  await crud({ table: "books", title: "বই", name: "title", flag: "is_published", order: "created_at", defaults: { stock: 10 },
    sub: (r) => `${(cats.find((c) => c.id === r.category_id) || {}).name || "ক্যাটাগরি নেই"} · ৳${bn(r.discount_price ?? r.price)} · স্টক ${bn(r.stock)}${r.stock < 1 ? " (শেষ)" : ""}`,
    extra: cats.length ? "" : '<p class="note">আগে "বইয়ের ক্যাটাগরি" থেকে ক্যাটাগরি যোগ করুন (অথবা setup.sql চালান)।</p>',
    fields: [["title", "বইয়ের নাম *"], ["author", "লেখক"], ["category_id", "ক্যাটাগরি", "select", [["", "বাছুন"], ...cats.map((c) => [c.id, c.name])]], ["price", "আসল দাম (টাকা) *", "number"], ["discount_price", "ছাড়ের পর দাম (থাকলে)", "number"], ["stock", "স্টক (কয়টি আছে)", "number"], ["cover_url", "কভার ছবি", "file"], ["gallery", "আরও ছবির লিংক (কমা বা নতুন লাইন দিয়ে আলাদা)", "area"], ["description", "বিবরণ", "area"], ["details", "বইয়ের তথ্য (সংস্করণ ইত্যাদি)", "area"], ["publisher", "প্রকাশনী"], ["language", "ভাষা (যেমন: বাংলা)"], ["pages", "পৃষ্ঠা সংখ্যা", "number"], ["isbn", "ISBN"], ["sample_url", "নমুনা পাতা (PDF — পাঠক পড়ে দেখবে)", "file"], ["release_date", "প্রকাশের তারিখ (YYYY-MM-DD)"], ["preorder", "প্রি-অর্ডার চালু (স্টক না থাকলেও অর্ডার নেওয়া যাবে)", "check"], ["sort_order", "ক্রম", "number"],
      ["is_featured", "ফিচার্ড বই", "check"], ["is_new", "নতুন প্রকাশিত", "check"], ["is_best", "জনপ্রিয়/বেস্ট সেলিং", "check"]],
    prepare: (o) => { if (o.price == null) { toast("আসল দাম দিন", true); throw new Error("price"); } return { ...o, stock: Math.round(o.stock ?? 0), pages: o.pages != null ? Math.round(o.pages) : null, release_date: o.release_date || null, publisher: o.publisher || null, language: o.language || null, isbn: o.isbn || null, sort_order: o.sort_order ?? 0, category_id: o.category_id || null }; } });
});

const ORDER_ST = [["pending", "নতুন/পেন্ডিং"], ["confirmed", "কনফার্মড"], ["processing", "প্যাকিং"], ["shipped", "শিপড"], ["delivered", "ডেলিভারড"], ["cancelled", "বাতিল"], ["returned", "ফেরত"]];
const PAYL = { cod: "ক্যাশ অন ডেলিভারি", bkash: "bKash", nagad: "Nagad" };
let orderFilter = "";
V.orders = wrap(async () => {
  const t = turn;
  let r = await sb.from("book_orders").select("*,book_order_items(title,qty,price,preorder),book_order_events(status,note,created_at)").order("created_at", { ascending: false }).limit(300);
  if (r.error) r = await sb.from("book_orders").select("*,book_order_items(title,qty,price)").order("created_at", { ascending: false }).limit(300);
  if (r.error) { toast(r.error.message, true); return; }
  const rows = r.data || []; if (t !== turn) return;
  const list = rows.filter((o) => !orderFilter || o.status === orderFilter), tm = (x) => new Date(x).toLocaleString("bn-BD", { dateStyle: "short", timeStyle: "short" });
  pane().innerHTML = `<h1>বইয়ের অর্ডার</h1><div class="chips">${[["", "সব (" + bn(rows.length) + ")"], ...ORDER_ST.map(([k, l]) => [k, `${l} (${bn(rows.filter((o) => o.status === k).length)})`])].map(([k, l]) => `<button class="pill ${k === orderFilter ? "on" : ""}" data-f="${k}">${l}</button>`).join("")}</div>
<div id="list">${list.length ? list.map((o) => `<div class="card"><div class="head"><b>#${esc(o.id.slice(0, 8).toUpperCase())}</b><span class="chip">${day(o.created_at)}</span></div><p><b>${esc(o.name)}</b> · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>${esc(o.address)}${o.area ? ` <span class="chip">${o.area === "dhaka" ? "ঢাকা সিটি" : "ঢাকার বাইরে"}</span>` : ""}${o.note ? "<br>নোট: " + esc(o.note) : ""}</p>
<ul>${(o.book_order_items || []).map((i) => `<li>${esc(i.title)} × ${bn(i.qty)} = ৳${bn(i.price * i.qty)}${i.preorder ? " <b>(প্রি-অর্ডার)</b>" : ""}</li>`).join("")}</ul>
<p>পেমেন্ট: <b>${PAYL[o.pay_method] || "ক্যাশ অন ডেলিভারি"}</b>${o.trx_id ? ` · TrxID: <b>${esc(o.trx_id)}</b>` : ""}${o.coupon_code ? ` · কুপন: ${esc(o.coupon_code)} (− ৳${bn(o.discount)})` : ""}<br>ডেলিভারি ৳${bn(o.delivery_charge)} · <b>মোট ৳${bn(o.total)}</b></p>
${(o.book_order_events || []).length ? `<details><summary>টাইমলাইন</summary><ul>${o.book_order_events.slice().sort((a, b) => a.created_at < b.created_at ? -1 : 1).map((e) => `<li>${(ORDER_ST.find((x) => x[0] === e.status) || [0, e.status])[1]} — ${tm(e.created_at)}${e.note ? " · " + esc(e.note) : ""}</li>`).join("")}</ul></details>` : ""}
<label>অবস্থা</label><select data-o="${o.id}">${ORDER_ST.map(([k, l]) => `<option value="${k}" ${k === o.status ? "selected" : ""}>${l}</option>`).join("")}</select></div>`).join("") : empty("কোনো অর্ডার নেই।")}</div>`;
  $(".chips").onclick = (e) => { const b = e.target.closest("button"); if (b) { orderFilter = b.dataset.f; V.orders(); } };
  $("#list").onchange = async (e) => {
    const s = e.target.closest("[data-o]"); if (!s) return;
    const old = rows.find((o) => o.id === s.dataset.o), back = ["cancelled", "returned"].includes(s.value) && !["cancelled", "returned"].includes(old.status);
    if (back && !confirm("বইগুলো স্টকে ফিরে যাবে। নিশ্চিত?")) { s.value = old.status; return; }
    let { error } = await sb.rpc("admin_set_order_status", { p_order: old.id, p_status: s.value, p_note: null });
    if (error && /admin_set_order_status|schema cache|Could not find/i.test(error.message)) { // update-15 চালানো হয়নি
      if (s.value === "returned") { toast("আগে update-15.sql চালান", true); s.value = old.status; return; }
      error = (await sb.from("book_orders").update({ status: s.value }).eq("id", old.id)).error;
    }
    if (error) { toast(error.message, true); s.value = old.status; return; }
    toast("অবস্থা বদলেছে"); V.orders();
  };
});

// ---------- কুপন ----------
V.bookcoupons = wrap(() => crud({ table: "book_coupons", title: "কুপন", name: "code", order: "created_at", flag: "is_active", defaults: { kind: "percent", is_active: true },
  sub: (r) => `${r.kind === "percent" ? bn(r.value) + "% ছাড়" : r.kind === "flat" ? "৳" + bn(r.value) + " ছাড়" : "ফ্রি ডেলিভারি"}${r.min_order ? " · ন্যূনতম ৳" + bn(r.min_order) : ""} · ব্যবহার ${bn(r.used_count || 0)}${r.usage_limit ? "/" + bn(r.usage_limit) : ""}`,
  extra: '<p class="note">ধরন: percent = শতাংশ ছাড়, flat = নির্দিষ্ট টাকা ছাড়, freeship = ফ্রি ডেলিভারি। তারিখ লিখুন YYYY-MM-DD ফরম্যাটে।</p>',
  fields: [["code", "কুপন কোড * (ইংরেজি, যেমন BOI50)"], ["kind", "ধরন", "select", [["percent", "শতাংশ (%)"], ["flat", "ফ্ল্যাট (টাকা)"], ["freeship", "ফ্রি ডেলিভারি"]]], ["value", "মান (% অথবা টাকা; ফ্রি ডেলিভারিতে ০)", "number"], ["min_order", "ন্যূনতম অর্ডার (টাকা)", "number"], ["max_discount", "সর্বোচ্চ ছাড় (শতাংশের ক্ষেত্রে)", "number"], ["usage_limit", "মোট কতবার ব্যবহার যাবে (ফাঁকা = সীমাহীন)", "number"], ["starts_at", "শুরুর তারিখ (ঐচ্ছিক)"], ["ends_at", "শেষ তারিখ (ঐচ্ছিক)"], ["note", "নোট"], ["is_active", "চালু", "check"]],
  prepare: (o) => { if (!o.code) { toast("কুপন কোড দিন", true); throw new Error("code"); } return { ...o, code: o.code.trim().toUpperCase(), value: o.value ?? 0, min_order: o.min_order ?? 0, starts_at: o.starts_at || null, ends_at: o.ends_at || null }; } }));

// ---------- রিভিউ ও স্টকে এলে জানান ----------
V.bookreviews = wrap(async () => {
  const t = turn, [rv, nt] = await Promise.all([sb.from("book_reviews").select("*,books(title)").order("created_at", { ascending: false }).limit(200), sb.from("book_notify").select("*,books(title)").order("created_at", { ascending: false }).limit(200)]);
  if (t !== turn) return;
  const R = rv.data || [], N = nt.data || [], star = (n) => "★".repeat(n) + "☆".repeat(5 - n);
  const grp = {}; N.forEach((x) => { (grp[x.book_id] = grp[x.book_id] || { t: x.books?.title || "বই", l: [] }).l.push(x); });
  pane().innerHTML = `<h1>রিভিউ ও নোটিফাই</h1><h3>⭐ রিভিউ (${bn(R.length)})</h3><div id="rl">${R.length ? R.map((r) => `<div class="card"><div class="head"><b>${esc(r.books?.title || "বই")}</b><span class="chip">${star(r.rating)}</span></div><p><b>${esc(r.name || "পাঠক")}</b>${r.verified ? " · ✔ ক্রেতা" : ""}${r.is_approved === false ? " · <i>লুকানো</i>" : ""}<br>${esc(r.body || "")}</p><div class="row"><button class="btn sm" data-h="${r.id}" data-v="${r.is_approved === false ? 1 : 0}">${r.is_approved === false ? "দেখান" : "লুকান"}</button> <button class="btn sm danger" data-d="${r.id}">মুছুন</button></div></div>`).join("") : empty("কোনো রিভিউ নেই।")}</div>
<h3>🔔 "স্টকে এলে জানান" অনুরোধ</h3>${Object.keys(grp).length ? Object.entries(grp).map(([id, g]) => `<div class="card"><div class="head"><b>${esc(g.t)}</b><span class="chip">${bn(g.l.length)}জন</span></div><p>${g.l.map((x) => `<a href="tel:${esc(x.phone)}">${esc(x.phone)}</a>`).join(" · ")}</p><button class="btn sm" data-c="${id}">জানানো হয়েছে (তালিকা মুছুন)</button></div>`).join("") : empty("কোনো অনুরোধ নেই।")}`;
  $("#rl").onclick = async (e) => { const h = e.target.closest("[data-h]"), d = e.target.closest("[data-d]"); if (h) { await q(sb.from("book_reviews").update({ is_approved: h.dataset.v === "1" }).eq("id", h.dataset.h)); V.bookreviews(); } if (d && confirm("রিভিউটি মুছবেন?")) { await q(sb.from("book_reviews").delete().eq("id", d.dataset.d)); V.bookreviews(); } };
  pane().onclick = async (e) => { const c = e.target.closest("[data-c]"); if (c && confirm("এই বইয়ের অনুরোধ-তালিকা মুছবেন?")) { await q(sb.from("book_notify").delete().eq("book_id", c.dataset.c)); V.bookreviews(); } };
});

// ---------- ডেলিভারি ও পেমেন্ট সেটিং ----------
const BSET = [["book_delivery_dhaka", "ঢাকা সিটিতে ডেলিভারি চার্জ (টাকা)", "60"], ["book_delivery_outside", "ঢাকার বাইরে ডেলিভারি চার্জ (টাকা)", "120"], ["free_delivery_min", "এত টাকার বেশি কিনলে ফ্রি ডেলিভারি (০ = বন্ধ)", "0"], ["bkash_number", "bKash নম্বর (ফাঁকা = bKash বন্ধ)", ""], ["nagad_number", "Nagad নম্বর (ফাঁকা = Nagad বন্ধ)", ""], ["book_return_note", "রিটার্ন/বদলের নিয়ম (বই পাতায় দেখাবে)", ""]];
V.booksettings = wrap(async () => {
  const t = turn, rows = await q(sb.from("site_settings").select("key,value").in("key", BSET.map((x) => x[0]))); if (t !== turn) return;
  const m = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  pane().innerHTML = `<h1>ডেলিভারি ও পেমেন্ট সেটিং</h1><div class="card"><form id="bs">${BSET.map(([k, l, d]) => `<label>${l}</label><input name="${k}" value="${esc(m[k] ?? d)}">`).join("")}<button class="btn" style="margin-top:12px">সেভ করুন</button></form></div><p class="note">ডেলিভারি চার্জ সার্ভারে যাচাই হয়, তাই ক্রেতা এটি বদলাতে পারবে না।</p>`;
  $("#bs").onsubmit = async (e) => { e.preventDefault(); const fd = new FormData(e.target); await q(sb.from("site_settings").upsert(BSET.map(([k]) => ({ key: k, value: String(fd.get(k) || "").trim() })), { onConflict: "key" })); toast("সেভ হয়েছে"); };
});
