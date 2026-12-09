(async () => {
  const { data, error } = await sb.from("question_banks").select("*").eq("is_published", true).order("sort_order");
  const rows = data || [];
  let wing = WINGS[param("w")] ? param("w") : "", cat = "", s = "";
  const draw = () => {
    $("#wingf").innerHTML = [["", "সব উইং"], ...Object.entries(WINGS).map(([k, w]) => [k, w.bn])].map(([k, l]) => `<button class="pill ${k === wing ? "on" : ""}" data-w="${k}">${l}</button>`).join("");
    const inW = rows.filter((r) => !wing || r.wing === wing), cats = [...new Set(inW.map((r) => r.category).filter(Boolean))];
    if (cat && !cats.includes(cat)) cat = "";
    $("#catf").innerHTML = cats.length ? [["", "সব ক্যাটাগরি"], ...cats.map((c) => [c, c])].map(([k, l]) => `<button class="pill ${k === cat ? "on" : ""}" data-c="${esc(k)}">${esc(l)}</button>`).join("") : "";
    const list = inW.filter((r) => (!cat || r.category === cat) && `${r.title} ${r.description || ""} ${r.category}`.toLowerCase().includes(s));
    $("#list").innerHTML = list.length ? `<div class="qgrid">${list.map((r) => `<div class="qcard ${r.wing}"><div class="qh">${url(r.thumbnail_url) ? `<img src="${esc(r.thumbnail_url)}" alt="" loading="lazy">` : `<span>${r.kind === "notes" ? "📄" : "📚"}</span>`}</div>
<div class="qb"><small><span class="wing-tag ${r.wing || ""}">${esc(WINGS[r.wing]?.bn || "")}</span>${r.category ? " · " + esc(r.category) : ""} · ${r.kind === "notes" ? "PDF নোট" : "প্রশ্নব্যাংক"}</small><b>${esc(r.title)}</b>${r.description ? `<p>${esc(r.description)}</p>` : ""}<a class="btn sm" href="${esc(r.drive_url)}" target="_blank" rel="noopener">খুলুন / ডাউনলোড →</a></div></div>`).join("")}</div>` : empty(error ? "লোড করা যায়নি।" : "এখানে এখনো কিছু যোগ হয়নি।");
  };
  $("#wingf").onclick = (e) => { const b = e.target.closest("button"); if (b) { wing = b.dataset.w; cat = ""; draw(); } };
  $("#catf").onclick = (e) => { const b = e.target.closest("button"); if (b) { cat = b.dataset.c; draw(); } };
  $("#find").oninput = (e) => { s = e.target.value.toLowerCase(); draw(); };
  draw(); reveal();
})();
