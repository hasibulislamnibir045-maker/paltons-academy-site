// পেস্ট করা লেখা থেকে MCQ প্রশ্ন বানায়
(function (root) {
  const SETS = [["ক", "খ", "গ", "ঘ", "ঙ"], ["a", "b", "c", "d", "e"]];
  const OPT = /^[*✓✔]?\s*\(?\s*([কখগঘঙA-Ea-e])\s*[).।]\s*/;
  const ANS = /^(?:সঠিক\s*)?(?:উত্তর|উঃ|correct\s*answer|answer|ans)\s*[:ঃ\-=.)]*\s*(.+)$/i;
  const EXP = /^(?:ব্যাখ্যা|explanation|exp)\s*[:ঃ\-=]\s*(.*)$/i;
  const NUM = /^(?:প্রশ্ন\s*)?[0-9০-৯]{1,3}\s*[.)।:ঃ]\s*/;
  const MARK = /(^\s*[*✓✔]\s*)|(\s*[*✓✔]\s*$)/;
  const place = (ch) => { for (const s of SETS) { const i = s.indexOf(String(ch).toLowerCase()); if (i >= 0) return [i, s]; } return null; };
  const num = (s) => Number(String(s).replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)));

  function answerIndex(v, opts) {
    const t = v.trim().replace(/[।.]$/, "").trim();
    const m = /^\(?\s*([কখগঘঙA-Ea-e])\s*(?:[).।]|$)/.exec(t);
    if (m) return place(m[1])[0];
    const same = opts.findIndex((o) => o.toLowerCase() === t.toLowerCase());
    if (same >= 0) return same;
    const n = num(t);
    return n >= 1 && n <= opts.length ? n - 1 : -1;
  }

  // একই লাইনে থাকা পরপর অপশন আলাদা করে: "ক) ঢাকা খ) খুলনা"
  function splitOptions(line) {
    const out = []; let rest = line;
    for (;;) {
      const m = OPT.exec(rest); if (!m) break;
      const [i, set] = place(m[1]), starred = /^[*✓✔]/.test(rest);
      let body = rest.slice(m[0].length), tail = "";
      const next = set[i + 1];
      if (next) {
        const re = new RegExp("\\s+(?=[*✓✔]?\\s*\\(?\\s*" + next + "\\s*[).।])", "i"), f = re.exec(body);
        if (f) { tail = body.slice(f.index).trim(); body = body.slice(0, f.index); }
      }
      out.push({ i, text: body.replace(MARK, "").trim(), right: starred || MARK.test(body) });
      if (!tail) break;
      rest = tail;
    }
    return out;
  }

  function parse(text) {
    const done = []; let q = null, exp = false;
    const push = () => { if (q) done.push(q); q = null; exp = false; };
    const fresh = () => ({ q: "", o: [], a: -1, e: "" });
    for (const raw of String(text || "").replace(/\r/g, "").split("\n")) {
      const line = raw.trim().replace(/^\*\*(.*)\*\*$/, "$1");
      if (!line) { if (q && q.o.length && q.a >= 0) push(); continue; }
      // Excel / Google Sheet থেকে কপি: প্রশ্ন, অপশন ৪টি, উত্তর, ব্যাখ্যা
      const cells = raw.split("\t").map((s) => s.trim());
      if (cells.length >= 6) {
        push();
        const o = cells.slice(1, 5);
        done.push({ q: cells[0].replace(NUM, ""), o: o.filter(Boolean), a: answerIndex(cells[5], o), e: cells[6] || "" });
        continue;
      }
      let m;
      if (q && (m = ANS.exec(line))) {
        const [val, ...why] = m[1].split(/\s*(?:ব্যাখ্যা|explanation)\s*[:ঃ\-]\s*/i);
        q.a = answerIndex(val, q.o); if (why.length) { q.e = why.join(" "); exp = true; }
        continue;
      }
      if (q && (m = EXP.exec(line))) { q.e = m[1]; exp = true; continue; }
      const numbered = NUM.test(line);
      if (!numbered && q && q.q && OPT.test(line)) {
        const parts = splitOptions(line);
        if (parts.length && parts[0].i === q.o.length) {
          for (const p of parts) { if (p.right) q.a = q.o.length; q.o.push(p.text); }
          continue;
        }
      }
      if (q && exp && !numbered && q.a >= 0) { q.e += " " + line; continue; }
      if (!q || numbered || q.o.length) { push(); q = fresh(); q.q = line.replace(NUM, ""); }
      else q.q += "\n" + line;
    }
    push();
    return done.map((x) => ({ ...x, error: !x.q ? "প্রশ্ন নেই" : x.o.length < 2 ? "অন্তত ২টি অপশন দিন" : x.o.some((o) => !o) ? "খালি অপশন আছে" : x.a < 0 || x.a >= x.o.length ? "সঠিক উত্তর পাওয়া যায়নি" : "" }));
  }

  function serialize(list) {
    return list.map((x, n) => `${n + 1}. ${x.q}\n` + x.o.map((o, i) => `${SETS[0][i]}) ${o}`).join("\n") + `\nউত্তর: ${SETS[0][x.a]}` + (x.e ? `\nব্যাখ্যা: ${x.e}` : "")).join("\n\n");
  }
  root.MCQ = { parse, serialize };
})(typeof window !== "undefined" ? window : globalThis);
