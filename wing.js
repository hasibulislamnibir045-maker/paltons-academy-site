// উইং পেজ: হিরো + স্বয়ংক্রিয় লুপ-স্লাইডারে কোর্স
const k = WINGS[param("w")] ? param("w") : "job", W = WINGS[k];
document.title = W.bn + " | পল্টন’স একাডেমি";
$("#whero").className = "whero " + k;
$("#whero .wrap").innerHTML = `<a href="index.html">← হোম</a><h1>${W.icon} ${W.title}</h1><p>${W.text}</p><div class="chips">${W.items.map((i) => `<span>${i}</span>`).join("")}</div>
<div class="wtabs" id="wtabs"><a href="#courses">📚 কোর্স</a><a href="exambatch.html?w=${k}">🗓 এক্সাম ব্যাচ</a><a href="written.html?w=${k}">✍️ লিখিত ব্যাচ</a><a href="modeltest.html?w=${k}">🧪 মডেল টেস্ট</a><a href="qbank.html?w=${k}">🗂 প্রশ্নব্যাংক</a></div>
<div class="row-btns"><a class="btn o" href="#courses">কোর্স দেখুন</a><a class="btn g" href="#routine">রুটিন ও ক্যালেন্ডার</a></div>`;
$("#whero .wrap").insertAdjacentHTML("beforeend", `<ul class="feats">${W.feats.map((i) => `<li>✔ ${i}</li>`).join("")}</ul><div class="chips other">${Object.entries(WINGS).filter(([x]) => x !== k).map(([x, o]) => `<a href="wing.html?w=${x}">${o.icon} ${o.bn} →</a>`).join("")}</div>`);

(async () => {
  const [c, w] = await Promise.all([allCourses(), sb.from("wings").select("id,name")]);
  const rows = (c.data || []).filter((x) => inWing(x, k));
  const grid = $("#courseGrid");
  if (!rows.length) {
    grid.innerHTML = c.error ? loadErr("কোর্স লোড করা যায়নি।") : empty("এই উইং-এর কোর্স শীঘ্রই আসছে।", '<a class="btn" href="apply.html">ভর্তি আবেদন করুন</a>');
  } else if (rows.length <= 4) {
    grid.className = "grid"; grid.innerHTML = rows.map(card).join("");
  } else {
    // স্বয়ংক্রিয় লুপ-স্লাইডার: একই কার্ড-সাইজ, জেস্টচারে অটো-স্ক্রল চলতে থাকে
    grid.className = "track loopable";
    grid.innerHTML = rows.map(card).join("");
    let timer = null, step = 1;
    const speed = () => Math.max(2600, Math.min(5200, 900 * grid.clientWidth / 340));
    const go = () => { timer = setInterval(() => { if (document.hidden) return; grid.scrollBy({ left: step * (grid.querySelector(".course")?.offsetWidth + 18 || 320), behavior: "smooth" }); }, speed()); };
    const edge = () => {
      if (grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 8) step = -1;        // শেষে পৌঁছালে পেছনে ফেরত
      else if (grid.scrollLeft <= 0) step = 1;                                           // শুরুতে এলে সামনে
    };
    const wake = () => { clearInterval(timer); edge(); go(); };
    grid.addEventListener("scroll", edge, { passive: true });
    // ব্যবহারকারী স্ক্রল করলে কিছুক্ষণ থেমে, তারপর আবার চালু
    let hold = null;
    ["pointerdown", "touchstart", "wheel"].forEach((ev) => grid.addEventListener(ev, () => { clearInterval(timer); clearTimeout(hold); hold = setTimeout(wake, 3200); }, { passive: true }));
    go();
  }
  calendar($("#cal"), (w.data || []).find((x) => x.name.startsWith(W.match))?.id);
})();
