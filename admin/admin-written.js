// লিখিত পরীক্ষা: প্রশ্ন তৈরি (বিষয়ভিত্তিক) ও খাতা দেখা/নম্বর
(function () {
  const st = document.createElement("style");
  st.textContent = `.wsub{border:1px solid var(--line);border-radius:14px;padding:12px;margin-top:10px;background:#fafbff}.wsub .top{display:flex;gap:8px;align-items:center;margin-bottom:8px}.wsub textarea{min-height:150px;font-family:inherit}
.wfil{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.wfil button{border:1px solid var(--line);background:#fff;border-radius:99px;padding:5px 14px;cursor:pointer;font:inherit}.wfil button.on{background:var(--pri);color:#fff;border-color:var(--pri)}
.wgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin:10px 0}.wgrid a,.wgrid button{display:block;border:1px solid var(--line);border-radius:10px;overflow:hidden;aspect-ratio:3/4;background:#f1f5f9;padding:0;cursor:pointer;position:relative}.wgrid img{width:100%;height:100%;object-fit:cover}.wgrid span{position:absolute;left:4px;top:4px;background:#000a;color:#fff;border-radius:6px;padding:0 6px;font-size:12px}
.wlb{position:fixed;inset:0;background:#000e;z-index:80;display:grid;grid-template-rows:auto 1fr;padding:12px}.wlb .bar{display:flex;gap:8px;justify-content:center;padding-bottom:8px}.wlb .view{overflow:auto;display:grid;place-items:center}.wlb img{max-width:100%;max-height:calc(100vh - 80px);transition:transform .2s}.wlb iframe{width:100%;height:calc(100vh - 80px);background:#fff;border:0}
.wqm{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin:8px 0}.wqm label{font-size:13px;color:var(--mute)}`;
  document.head.append(st);

  const NUM = /^\s*([0-9০-৯]+)\s*[.)।:]\s*/;
  const en = (s) => String(s).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));
  // টেক্সট → প্রশ্ন তালিকা। প্রতি প্রশ্ন "১. প্রশ্ন [৫]" ; "img: লিংক" লাইনে ছবি
  function parseQs(text, subject, defMarks) {
    const out = []; let cur = null;
    const push = () => { if (cur && cur.text.trim()) out.push(cur); cur = null; };
    const blocks = !text.split("\n").some((l) => NUM.test(l));
    for (const raw of text.split("\n")) {
      const l = raw.replace(/\s+$/, "");
      if (blocks) { if (!l.trim()) { push(); continue; } if (!cur) cur = { text: "" }; }
      else if (NUM.test(l)) { push(); cur = { text: l.replace(NUM, ""), no: Number(en(l.match(NUM)[1])) }; continue; }
      else if (!cur) continue;
      const im = l.match(/^\s*img:\s*(https?:\S+)/i);
      if (im) cur.image = im[1]; else cur.text += (cur.text ? "\n" : "") + l;
    }
    push();
    return out.map((q, i) => {
      let t = q.text.trim(), mk = defMarks;
      const m = t.match(/[\[(]\s*([0-9০-৯.]+)\s*(?:নম্বর)?\s*[\])]\s*$/);
      if (m) { mk = Number(en(m[1])); t = t.slice(0, m.index).trim(); }
      return { subject, no: i + 1, text: t, marks: mk || null, ...(q.image ? { image: q.image } : {}) };
    });
  }
  const dump = (qs) => qs.map((q) => `${q.no}. ${q.text}${q.marks ? ` [${q.marks}]` : ""}${q.image ? "\nimg: " + q.image : ""}`).join("\n\n");

  window.writtenForm = function (x, courses, pre) {
    ++turn;
    const F = [["title", "পরীক্ষার নাম *"], ["course_id", "কোর্স / ব্যাচ", "select", [["", "সবার জন্য ফ্রি (লগইন লাগবে)"], ...courses.map((c) => [c.id, c.title])]], ["full_marks", "পূর্ণমান", "number"], ["duration_min", "সময় (মিনিট) *", "number"], ["starts_at", "শুরুর সময়", "datetime-local"], ["ends_at", "জমার শেষ সময়", "datetime-local"], ["paper_url", "প্রশ্নপত্র PDF/ছবি", "file"], ["paper_text", "নির্দেশনা / অতিরিক্ত প্রশ্ন (ঐচ্ছিক)", "area"], ["answer_key_url", "উত্তরপত্র PDF (ফলাফল দেওয়ার পর দেখাবে)", "file"], ["answer_key_text", "উত্তরপত্র টেক্সট (ঐচ্ছিক)", "area"], ["show_merit", "মেধাতালিকা দেখান", "check"], ["is_published", "প্রকাশ করুন", "check"]];
    const v = x ? { ...x, starts_at: local(x.starts_at), ends_at: local(x.ends_at) } : { is_published: true, show_merit: true, duration_min: 60, ...pre };
    const groups = {};
    for (const qq of x?.written_questions || []) (groups[qq.subject || ""] ||= []).push(qq);
    const subs = Object.keys(groups).length ? Object.entries(groups) : [["", []]];
    const block = ([name, qs]) => `<div class="wsub"><div class="top"><input class="sn" placeholder="বিষয় (যেমন: বাংলা, ইংরেজি, গণিত)" value="${esc(name)}"><input class="dm" type="number" min="0" step="any" placeholder="প্রতি প্রশ্নে নম্বর" style="max-width:150px"><button type="button" class="btn g sm rm">✕</button></div><textarea class="qt" placeholder="১. প্রথম প্রশ্ন [১০]&#10;&#10;২. দ্বিতীয় প্রশ্ন [৫]&#10;img: https://ছবির-লিংক (ঐচ্ছিক)">${esc(dump(qs))}</textarea><small class="pc"></small></div>`;
    pane().innerHTML = `<div class="head"><h1>${x ? "লিখিত পরীক্ষা এডিট" : "নতুন লিখিত পরীক্ষা"}</h1><button class="btn g" id="back">← তালিকা</button></div>
<form class="card" id="wform"><div class="fields">${F.map((f) => field(f, v[f[0]])).join("")}</div>
<h3 style="margin-top:18px">প্রশ্ন (বিষয় অনুযায়ী)</h3><p class="sub">একসাথে পেস্ট করুন — নম্বর দিন ১, ২, ৩… । প্রশ্নের শেষে [৫] লিখলে সেই প্রশ্নের নম্বর ৫। ছবি লাগলে আলাদা লাইনে <code>img: লিংক</code>।</p>
<div id="subs">${subs.map(block).join("")}</div><button type="button" class="btn g sm" id="addsub" style="margin-top:10px">+ আরেকটি বিষয়</button>
<div><button class="btn o" style="margin-top:14px">সেভ করুন</button></div></form>`;
    const count = () => $$(".wsub").forEach((b) => { const n = parseQs(b.querySelector(".qt").value, "", 0).length; b.querySelector(".pc").textContent = n ? `✓ ${bn(n)}টি প্রশ্ন পাওয়া গেছে` : ""; });
    $("#back").onclick = () => V.exams();
    $("#addsub").onclick = () => { $("#subs").insertAdjacentHTML("beforeend", block(["", []])); count(); };
    $("#subs").oninput = count; $("#subs").onclick = (e) => { if (e.target.closest(".rm") && $$(".wsub").length > 1) e.target.closest(".wsub").remove(); };
    count();
    $("#wform").onsubmit = async (e) => {
      e.preventDefault();
      const o = readFields(F);
      if (!o.title) return toast("পরীক্ষার নাম দিন", true);
      const qs = [];
      $$(".wsub").forEach((b, bi) => qs.push(...parseQs(b.querySelector(".qt").value, b.querySelector(".sn").value.trim() || (bi ? "বিষয় " + (bi + 1) : ""), Number(b.querySelector(".dm").value) || 0)));
      if (!qs.length && !o.paper_text && !o.paper_url) return toast("প্রশ্ন লিখুন অথবা প্রশ্নপত্র PDF দিন", true);
      let k = 0; qs.forEach((q) => { q.no = qs.filter((z, j) => j < k && z.subject === q.subject).length + 1; k++; });
      o.written_questions = qs; o.duration_min = o.duration_min || 60;
      if (!o.full_marks && qs.some((q) => q.marks)) o.full_marks = qs.reduce((a, q) => a + (q.marks || 0), 0);
      for (const f of ["starts_at", "ends_at"]) o[f] = o[f] && new Date(o[f]).toISOString();
      o.kind = "written";
      await q(x ? sb.from("exams").update(o).eq("id", x.id) : sb.from("exams").insert(o));
      toast("সেভ হয়েছে"); V.exams();
    };
  };

  const csvDl = (name, rows) => { const c = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + c], { type: "text/csv" })); a.download = name + ".csv"; a.click(); };

  window.writtenResults = async function (x) {
    const t = ++turn;
    const rows = await q(sb.from("written_submissions").select("*,profiles(full_name,email,phone)").eq("exam_id", x.id).order("roll", { nullsFirst: false }));
    if (t !== turn) return;
    let flt = "all", mode = "cards";
    const st = (r) => (r.marks != null ? "checked" : r.status === "draft" ? "draft" : "submitted");
    const nm = (r) => r.profiles?.full_name || r.profiles?.email || "-";
    const QS = x.written_questions || [];
    const sign = async (p) => (await sb.storage.from("written-answers").createSignedUrl(p, 3600)).data?.signedUrl;
    const draw = () => {
      const list = rows.filter((r) => flt === "all" || st(r) === flt), n = (k) => rows.filter((r) => st(r) === k).length;
      const done = rows.filter((r) => r.marks != null).sort((a, b) => b.marks - a.marks);
      pane().innerHTML = `<div class="head"><h1>${esc(x.title)}: খাতা (${bn(rows.length)})</h1><div class="row-btns"><button class="btn g" id="csv">⬇ CSV</button><button class="btn g" id="mode">${mode === "cards" ? "📋 নম্বর তুলুন (টেবিল)" : "🗂 কার্ড"}</button><button class="btn g" id="back">← তালিকা</button></div></div>
<div class="wfil">${[["all", "সব", rows.length], ["submitted", "দেখা হয়নি", n("submitted")], ["checked", "দেখা হয়েছে", n("checked")], ["draft", "লিখছে/জমা দেয়নি", n("draft")]].map(([k, l, c]) => `<button data-f="${k}" class="${flt === k ? "on" : ""}">${l} (${bn(c)})</button>`).join("")}</div>
${mode === "table" ? `<div class="card"><table class="tbl"><thead><tr><th>রোল</th><th>নাম</th><th>নম্বর${x.full_marks ? " /" + bn(x.full_marks) : ""}</th><th></th></tr></thead><tbody>${list.map((r) => `<tr data-id="${r.id}"><td>${bn(r.roll || 0)}</td><td>${esc(nm(r))}</td><td><input type="number" step="any" min="0" ${x.full_marks ? `max="${x.full_marks}"` : ""} value="${r.marks ?? ""}" style="width:90px"></td><td><button class="btn o sm sv">সেভ</button></td></tr>`).join("")}</tbody></table></div>`
        : list.map((r) => card(r)).join("") || '<p class="note">কেউ নেই।</p>'}
${done.length ? `<div class="card"><h3>🏆 মেধাতালিকা প্রিভিউ</h3>${done.slice(0, 10).map((r, i) => `<p>${bn(i + 1)}. ${esc(nm(r))} — <b>${bn(r.marks)}</b></p>`).join("")}</div>` : ""}`;
      $("#back").onclick = () => V.exams();
      $("#mode").onclick = () => { mode = mode === "cards" ? "table" : "cards"; draw(); };
      $("#csv").onclick = () => csvDl("written-" + x.title, [["রোল", "নাম", "ইমেইল/ফোন", "অবস্থা", "নম্বর", "মন্তব্য", "জমার সময়"], ...rows.map((r) => [r.roll, nm(r), r.profiles?.email || r.profiles?.phone, st(r), r.marks, r.feedback, r.submitted_at])]);
      $$("[data-f]").forEach((b) => b.onclick = () => { flt = b.dataset.f; draw(); });
      $$("tr[data-id] .sv").forEach((b) => b.onclick = async () => {
        const tr = b.closest("tr"), r = rows.find((z) => z.id === tr.dataset.id), v = tr.querySelector("input").value;
        if (v === "") return toast("নম্বর দিন", true);
        await q(sb.from("written_submissions").update({ marks: Number(v) }).eq("id", r.id)); r.marks = Number(v); r.status = "checked"; toast("সেভ হয়েছে");
      });
      $$("form[data-id]").forEach(wire);
    };
    const card = (r) => `<form class="card" data-id="${r.id}" id="c${r.id}"><div class="head" style="margin:0"><div><b>${r.roll ? "রোল " + bn(r.roll) + " · " : ""}${esc(nm(r))}</b><br><small>${r.submitted_at && r.status !== "draft" ? "জমা: " + day(r.submitted_at) : "জমা দেয়নি"}${r.auto_submitted ? " · সময় শেষে অটো-জমা" : ""}${r.time_taken_sec ? " · সময় লেগেছে " + bn(Math.round(r.time_taken_sec / 60)) + " মি." : ""}</small></div><span class="chip ${r.marks != null ? "ok" : "wait"}">${r.marks != null ? "দেখা হয়েছে" : "দেখা বাকি"}</span></div>
<div class="wgrid" data-files="${esc(JSON.stringify(r.answer_files || []))}"></div>${url(r.answer_url) ? `<a class="btn g sm" target="_blank" rel="noopener" href="${esc(r.answer_url)}">পুরনো লিংক</a>` : ""}
${Object.keys(r.answers || {}).some((k) => (r.answers[k] || "").trim()) || r.answer_text ? `<details><summary>টাইপ করা উত্তর</summary>${r.answer_text ? `<p style="white-space:pre-wrap">${esc(r.answer_text)}</p>` : ""}${QS.map((q, i) => (r.answers?.[i] || "").trim() ? `<p><b>${esc(q.subject || "")} ${bn(q.no || i + 1)}:</b> <span style="white-space:pre-wrap">${esc(r.answers[i])}</span></p>` : "").join("")}</details>` : ""}
${QS.some((q) => q.marks) ? `<div class="wqm">${QS.map((q, i) => `<div><label>${esc(q.subject || "")} ${bn(q.no || i + 1)}${q.marks ? " /" + bn(q.marks) : ""}</label><input type="number" step="any" min="0" ${q.marks ? `max="${q.marks}"` : ""} data-qi="${i}" value="${r.question_marks?.[i] ?? ""}"></div>`).join("")}</div>` : ""}
<div class="fields"><div><label>মোট নম্বর${x.full_marks ? " (পূর্ণমান " + bn(x.full_marks) + ")" : ""}</label><input name="marks" type="number" step="any" min="0" ${x.full_marks ? `max="${x.full_marks}"` : ""} value="${r.marks ?? ""}" required></div><div><label>মন্তব্য</label><input name="feedback" value="${esc(r.feedback || "")}"></div></div>
<div class="row-btns" style="margin-top:10px"><button class="btn o">সেভ করুন</button><button type="button" class="btn g nx">সেভ ও পরের খাতা →</button></div></form>`;
    async function wire(f) {
      const r = rows.find((z) => z.id === f.dataset.id), g = f.querySelector(".wgrid"), fl = JSON.parse(g.dataset.files || "[]");
      const urls = await Promise.all(fl.map((z) => sign(z.path)));
      g.innerHTML = fl.map((z, i) => z.type?.startsWith("image") && urls[i] ? `<button type="button" data-v="${i}"><img src="${esc(urls[i])}" alt=""><span>${bn(i + 1)}</span></button>` : `<a target="_blank" rel="noopener" href="${esc(urls[i] || "#")}" style="display:grid;place-items:center;font-size:34px">📄<span>${bn(i + 1)}</span></a>`).join("") || '<small>কোনো ছবি/PDF নেই</small>';
      g.onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) lightbox(urls, fl, +b.dataset.v); };
      f.querySelectorAll("[data-qi]").forEach((i) => i.oninput = () => { f.elements.marks.value = [...f.querySelectorAll("[data-qi]")].reduce((a, z) => a + (Number(z.value) || 0), 0); });
      const save = async () => {
        const qm = {}; f.querySelectorAll("[data-qi]").forEach((i) => { if (i.value !== "") qm[i.dataset.qi] = Number(i.value); });
        await q(sb.from("written_submissions").update({ marks: Number(f.elements.marks.value), feedback: f.elements.feedback.value.trim() || null, question_marks: qm }).eq("id", r.id));
        r.marks = Number(f.elements.marks.value); r.status = "checked"; toast("নম্বর সেভ হয়েছে");
      };
      f.onsubmit = async (e) => { e.preventDefault(); await save(); };
      f.querySelector(".nx").onclick = async () => { if (!f.reportValidity()) return; await save(); const nx = f.nextElementSibling; if (nx?.matches("form[data-id]")) nx.scrollIntoView({ behavior: "smooth" }); };
    }
    function lightbox(urls, fl, i) {
      let rot = 0; const d = document.createElement("div"); d.className = "wlb";
      const show = () => { d.querySelector(".view").innerHTML = `<img src="${esc(urls[i])}" style="transform:rotate(${rot}deg)">`; };
      d.innerHTML = `<div class="bar"><button class="btn g sm" data-k="p">◀</button><button class="btn g sm" data-k="r">⟳ ঘোরান</button><button class="btn g sm" data-k="n">▶</button><button class="btn o sm" data-k="x">✕ বন্ধ</button></div><div class="view"></div>`;
      d.onclick = (e) => { const k = e.target.closest("[data-k]")?.dataset.k; if (!k) return; if (k === "x") d.remove(); else { if (k === "r") rot = (rot + 90) % 360; else { i = (i + (k === "n" ? 1 : -1) + fl.length) % fl.length; rot = 0; if (!fl[i].type?.startsWith("image")) return window.open(urls[i]); } show(); } };
      document.body.append(d); show();
    }
    draw();
  };
})();
