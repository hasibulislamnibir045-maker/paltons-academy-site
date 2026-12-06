// বইয়ের দোকান: বই, ক্যাটাগরি, অর্ডার
V.bookcats = () => crud({ table: "book_categories", title: "বইয়ের ক্যাটাগরি", name: "name", order: "sort_order", asc: true, fields: [["name", "ক্যাটাগরির নাম *"], ["sort_order", "ক্রম", "number"]], prepare: (o) => ({ ...o, sort_order: o.sort_order ?? 0 }) });

V.books = async () => {
  const cats = await q(sb.from("book_categories").select("id,name").order("sort_order"));
  await crud({ table: "books", title: "বই", name: "title", flag: "is_published", order: "created_at", defaults: { stock: 10 },
    sub: (r) => `${(cats.find((c) => c.id === r.category_id) || {}).name || "ক্যাটাগরি নেই"} · ৳${bn(r.discount_price ?? r.price)} · স্টক ${bn(r.stock)}${r.stock < 1 ? " (শেষ)" : ""}`,
    extra: cats.length ? "" : '<p class="note">আগে "বইয়ের ক্যাটাগরি" থেকে ক্যাটাগরি যোগ করুন (অথবা setup.sql চালান)।</p>',
    fields: [["title", "বইয়ের নাম *"], ["author", "লেখক"], ["category_id", "ক্যাটাগরি", "select", [["", "বাছুন"], ...cats.map((c) => [c.id, c.name])]], ["price", "আসল দাম (টাকা) *", "number"], ["discount_price", "ছাড়ের পর দাম (থাকলে)", "number"], ["stock", "স্টক (কয়টি আছে)", "number"], ["cover_url", "কভার ছবি", "file"], ["gallery", "আরও ছবির লিংক (কমা বা নতুন লাইন দিয়ে আলাদা)", "area"], ["description", "বিবরণ", "area"], ["details", "বইয়ের তথ্য (পৃষ্ঠা, সংস্করণ ইত্যাদি)", "area"], ["sort_order", "ক্রম", "number"],
      ["is_featured", "ফিচার্ড বই", "check"], ["is_new", "নতুন প্রকাশিত", "check"], ["is_best", "জনপ্রিয়/বেস্ট সেলিং", "check"]],
    prepare: (o) => { if (o.price == null) { toast("আসল দাম দিন", true); throw new Error("price"); } return { ...o, stock: Math.round(o.stock ?? 0), sort_order: o.sort_order ?? 0, category_id: o.category_id || null }; } });
};

const ORDER_ST = [["pending", "নতুন/পেন্ডিং"], ["confirmed", "কনফার্মড"], ["processing", "প্রসেসিং"], ["shipped", "শিপড"], ["delivered", "ডেলিভারড"], ["cancelled", "বাতিল"]];
let orderFilter = "";
V.orders = async () => {
  const t = turn, rows = await q(sb.from("book_orders").select("*,book_order_items(title,qty,price)").order("created_at", { ascending: false }).limit(300));
  if (t !== turn) return;
  const list = rows.filter((o) => !orderFilter || o.status === orderFilter);
  pane().innerHTML = `<h1>বইয়ের অর্ডার</h1><div class="chips">${[["", "সব (" + bn(rows.length) + ")"], ...ORDER_ST.map(([k, l]) => [k, `${l} (${bn(rows.filter((o) => o.status === k).length)})`])].map(([k, l]) => `<button class="pill ${k === orderFilter ? "on" : ""}" data-f="${k}">${l}</button>`).join("")}</div>
<div id="list">${list.length ? list.map((o) => `<div class="card"><div class="head"><b>#${esc(o.id.slice(0, 8).toUpperCase())}</b><span class="chip">${day(o.created_at)}</span></div><p><b>${esc(o.name)}</b> · <a href="tel:${esc(o.phone)}">${esc(o.phone)}</a><br>${esc(o.address)}${o.note ? "<br>নোট: " + esc(o.note) : ""}</p>
<ul>${(o.book_order_items || []).map((i) => `<li>${esc(i.title)} × ${bn(i.qty)} = ৳${bn(i.price * i.qty)}</li>`).join("")}</ul><p>ডেলিভারি ৳${bn(o.delivery_charge)} · <b>মোট ৳${bn(o.total)}</b></p>
<label>অবস্থা</label><select data-o="${o.id}">${ORDER_ST.map(([k, l]) => `<option value="${k}" ${k === o.status ? "selected" : ""}>${l}</option>`).join("")}</select></div>`).join("") : empty("কোনো অর্ডার নেই।")}</div>`;
  $(".chips").onclick = (e) => { const b = e.target.closest("button"); if (b) { orderFilter = b.dataset.f; V.orders(); } };
  $("#list").onchange = async (e) => {
    const s = e.target.closest("[data-o]"); if (!s) return;
    const old = rows.find((o) => o.id === s.dataset.o);
    if (s.value === "cancelled" && old.status !== "cancelled") { if (!confirm("বাতিল করলে বইগুলো স্টকে ফিরে যাবে। নিশ্চিত?")) { s.value = old.status; return; } for (const i of old.book_order_items || []) { const b = (await sb.from("books").select("id,stock").eq("title", i.title).limit(1).maybeSingle()).data; if (b) await sb.from("books").update({ stock: b.stock + i.qty }).eq("id", b.id); } }
    await q(sb.from("book_orders").update({ status: s.value }).eq("id", old.id)); toast("অবস্থা বদলেছে"); V.orders();
  };
};
