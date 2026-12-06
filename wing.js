const k = WINGS[param("w")] ? param("w") : "job", W = WINGS[k];
document.title = W.bn + " | পল্টন’স একাডেমি";
$("#whero").className = "whero " + k;
$("#whero .wrap").innerHTML = `<a href="index.html">← হোম</a><h1>${W.icon} ${W.title}</h1><p>${W.text}</p><div class="chips">${W.items.map((i) => `<span>${i}</span>`).join("")}</div>
<div class="row-btns"><a class="btn o" href="#courses">কোর্স দেখুন</a><a class="btn g" href="#routine">রুটিন ও ক্যালেন্ডার</a></div>`;
$("#whero .wrap").insertAdjacentHTML("beforeend", `<ul class="feats">${W.feats.map((i) => `<li>✔ ${i}</li>`).join("")}</ul><div class="chips other">${Object.entries(WINGS).filter(([x]) => x !== k).map(([x, o]) => `<a href="wing.html?w=${x}">${o.icon} ${o.bn} →</a>`).join("")}</div>`);
(async () => {
  const [c, w] = await Promise.all([allCourses(), sb.from("wings").select("id,name")]);
  const rows = (c.data || []).filter((x) => inWing(x, k));
  $("#courseGrid").innerHTML = rows.length ? rows.map(card).join("") : empty(c.error ? "কোর্স লোড করা যায়নি।" : "এই উইং-এর কোর্স শীঘ্রই আসছে।", '<a class="btn" href="apply.html">ভর্তি আবেদন করুন</a>');
  calendar($("#cal"), (w.data || []).find((x) => x.name.startsWith(W.match))?.id);
})();
