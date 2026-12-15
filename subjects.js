// Subjects: upload PDF / PowerPoint / Word / text and get flashcards, a quiz and a study guide.
// Everything runs in the browser. Files are never uploaded anywhere, and subjects are saved on this device.
(function () {
  "use strict";
  var LIBS = {
    pdf: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
    pdfWorker: "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
    zip: "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"
  };
  var COLORS = ["#e9f7c0", "#dff0fb", "#fdeccd", "#f6e3f2", "#e4e8fb", "#fbe3d9"];
  var ICONS = ["leaf", "user", "book", "target", "globe", "spark"];
  var MAX_MB = 40;

  // ---------------------------------------------------------------- small helpers
  var tick = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
  var rnd = function (a) { var b = a.slice(), i, j, t; for (i = b.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = b[i]; b[i] = b[j]; b[j] = t; } return b; };
  var BUL = /^\s*[\u2022\u25aa\u25cf\u25e6\u25a0\u00b7\u2219\u2023\u2043\uf0b7\uf0a7\u2192\-\u2013\u2014*]+\s*/;
  var clean = function (s) { return String(s || "").replace(/[\u00a0\u200b\ufeff]/g, " ").replace(BUL, "").replace(/\s+/g, " ").trim(); };
  var cut = function (s, n) { if (s.length <= n) return s; var c = s.slice(0, n), i = c.lastIndexOf(" "); return (i > n * 0.6 ? c.slice(0, i) : c).replace(/[,;:\s]+$/, "") + "\u2026"; };
  var cap = function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
  var firstSentences = function (s, n) { if (s.length <= n) return s; var m = s.slice(0, n).match(/^.*[.!?](?=\s|$)/); return m && m[0].length > 40 ? m[0] : cut(s, n); };
  var sentences = function (line) { return (line.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [line]).map(function (x) { return x.trim(); }).filter(Boolean); };
  var STOP = new Set("the and for with that this these those from have has had was were are is its their they them then than which what when where who whom how why also into onto over under about after before between during each other some such only more most many much very can may will would should could not nor but yet any all both either one two three your you our out use used using based within without through while because however therefore thus together different another directly usually certain several various include includes including examples called known define defined simple general common specific often always never really actually already around against among whether without another".split(" "));

  // ---------------------------------------------------------------- loading libraries on demand
  var loaded = {};
  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    return (loaded[src] = new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src; s.onload = function () { res(); };
      s.onerror = function () { delete loaded[src]; rej(new Error("Could not load the file reader. Check your internet connection and try again.")); };
      document.head.appendChild(s);
    }));
  }
  function needZip() { return window.JSZip ? Promise.resolve() : loadScript(LIBS.zip); }
  function needPdf() {
    return (window.pdfjsLib ? Promise.resolve() : loadScript(LIBS.pdf)).then(function () {
      try {
        if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob(['importScripts("' + LIBS.pdfWorker + '");'], { type: "text/javascript" }));
        }
      } catch (e) { pdfjsLib.GlobalWorkerOptions.workerSrc = LIBS.pdfWorker; }
    });
  }

  // ---------------------------------------------------------------- extraction: every reader returns units = [{title, lines[]}]
  function reflow(lines) {   // join lines that were wrapped in the middle of a sentence
    var out = [];
    lines.forEach(function (l) {
      var prev = out[out.length - 1], t = l.replace(/\s+$/, "");
      if (prev && !BUL.test(t) && !/[.!?:;]$/.test(prev) && /^[a-z0-9(]/.test(t.trim())) out[out.length - 1] = prev + " " + t.trim();
      else out.push(t);
    });
    return out;
  }

  function extractPdf(file, prog) {
    return needPdf().then(function () { return file.arrayBuffer(); }).then(function (buf) {
      return pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    }).then(async function (doc) {
      var pages = [], count = {}, total = 0;
      for (var p = 1; p <= doc.numPages; p++) {
        prog("Reading " + file.name + " \u00b7 page " + p + " of " + doc.numPages, p / doc.numPages);
        var tc = await (await doc.getPage(p)).getTextContent(), lines = [], cur = null, prevEnd = 0;
        tc.items.forEach(function (it) {
          if (typeof it.str !== "string") return;
          var y = it.transform[5], x = it.transform[4], size = Math.abs(it.height || it.transform[3] || 0);
          if (!cur || Math.abs(y - cur.y) > Math.max(2, size * 0.5)) { cur = { y: y, size: 0, t: "" }; lines.push(cur); prevEnd = x; }
          if (it.str && cur.t && !/\s$/.test(cur.t) && !/^\s/.test(it.str) && x - prevEnd > size * 0.15) cur.t += " ";
          cur.t += it.str; prevEnd = x + (it.width || 0);
          if (it.str.trim()) { cur.size = Math.max(cur.size, size); }
          if (it.hasEOL) cur = null;
        });
        lines = lines.filter(function (l) { return l.t.trim(); });
        lines.forEach(function (l) { var k = Math.round(l.size); count[k] = (count[k] || 0) + l.t.length; total += l.t.length; });
        pages.push(lines);
        if (p % 5 === 0) await tick();
      }
      if (total < 40) throw new Error(file.name + " has no readable text (it may be a scanned PDF). Try a text-based PDF or paste the notes.");
      var body = 0, best = -1; Object.keys(count).forEach(function (k) { if (count[k] > best) { best = count[k]; body = +k; } });
      return pages.map(function (lines) {
        var head = [], rest = [], lead = true;
        lines.forEach(function (l) {
          var t = clean(l.t);
          if (lead && l.size >= body * 1.18 && t.length <= 100 && t.length > 1) head.push(t); else { lead = false; rest.push(l.t); }
        });
        return { title: head.join(" ") || null, lines: reflow(rest) };
      });
    });
  }

  var xml = function (s) { return new DOMParser().parseFromString(s, "application/xml"); };
  var byName = function (root, name) { return [].slice.call(root.getElementsByTagName(name)); };
  var num = function (s) { return +(s.match(/(\d+)\.xml$/) || [0, 0])[1]; };
  function paraText(p) { return byName(p, "a:t").map(function (t) { return t.textContent; }).join(""); }

  function extractPptx(file, prog) {
    return needZip().then(function () { return file.arrayBuffer(); }).then(function (buf) { return JSZip.loadAsync(buf); }).then(async function (zip) {
      var names = Object.keys(zip.files).filter(function (n) { return /^ppt\/slides\/slide\d+\.xml$/.test(n); }).sort(function (a, b) { return num(a) - num(b); });
      if (!names.length) throw new Error(file.name + " doesn't look like a .pptx file. Older .ppt files: save them as .pptx or PDF first.");
      var units = [];
      for (var i = 0; i < names.length; i++) {
        prog("Reading " + file.name + " \u00b7 slide " + (i + 1) + " of " + names.length, (i + 1) / names.length);
        var doc = xml(await zip.files[names[i]].async("string")), title = null, lines = [];
        byName(doc, "p:sp").concat(byName(doc, "p:graphicFrame")).forEach(function (sp) {
          var ph = byName(sp, "p:ph")[0], type = ph && ph.getAttribute("type"), paras = byName(sp, "a:p").map(paraText).map(clean).filter(Boolean);
          if (/^(sldNum|dt|ftr)$/.test(type || "")) return;
          if ((type === "title" || type === "ctrTitle") && !title) title = paras.join(" ");
          else lines = lines.concat(paras);
        });
        // speaker notes are often the best explanations
        var rel = zip.files[names[i].replace("slides/", "slides/_rels/") + ".rels"];
        if (rel) {
          var m = (await rel.async("string")).match(/Target="\.\.\/notesSlides\/(notesSlide\d+\.xml)"/);
          if (m && zip.files["ppt/notesSlides/" + m[1]]) {
            var nd = xml(await zip.files["ppt/notesSlides/" + m[1]].async("string"));
            byName(nd, "p:sp").forEach(function (sp) {
              var ph = byName(sp, "p:ph")[0];
              if (ph && ph.getAttribute("type") === "body") byName(sp, "a:p").map(paraText).map(clean).filter(function (t) { return t && !/\b(students?|the class|audience|presenter|slide \d+)\b/i.test(t); }).forEach(function (t) { lines.push(t); });
            });
          }
        }
        if (!title && lines.length && lines[0].length <= 80) title = lines.shift();
        units.push({ title: title, lines: lines });
        if (i % 8 === 7) await tick();
      }
      return units;
    });
  }

  function extractDocx(file, prog) {
    return needZip().then(function () { return file.arrayBuffer(); }).then(function (buf) { return JSZip.loadAsync(buf); }).then(function (zip) {
      if (!zip.files["word/document.xml"]) throw new Error(file.name + " doesn't look like a .docx file. Older .doc files: save them as .docx or PDF first.");
      prog("Reading " + file.name, 0.5);
      return zip.files["word/document.xml"].async("string");
    }).then(function (s) {
      var doc = xml(s), units = [], cur = { title: null, lines: [] };
      byName(doc, "w:p").forEach(function (p) {
        var t = clean(byName(p, "w:t").map(function (x) { return x.textContent; }).join("")); if (!t) return;
        var st = byName(p, "w:pStyle")[0], sv = st ? st.getAttribute("w:val") : "";
        if (/^(Heading\d|Title|heading\d)/.test(sv) && t.length <= 120) { if (cur.title || cur.lines.length) units.push(cur); cur = { title: t, lines: [] }; }
        else cur.lines.push(t);
      });
      units.push(cur);
      return units;
    });
  }

  function fromText(text, name) {   // .txt, .md and pasted notes
    var units = [], cur = { title: name || null, lines: [] };
    String(text).split(/\r?\n/).forEach(function (raw) {
      var h = raw.match(/^\s{0,3}#{1,4}\s+(.+)$/);
      if (h) { if (cur.title || cur.lines.length) units.push(cur); cur = { title: clean(h[1]), lines: [] }; }
      else if (raw.trim()) cur.lines.push(raw.trim());
    });
    units.push(cur);
    units.forEach(function (u) { u.lines = reflow(u.lines); });
    return units;
  }

  function extract(file, prog) {
    var n = file.name.toLowerCase();
    if (file.size > MAX_MB * 1048576) return Promise.reject(new Error(file.name + " is larger than " + MAX_MB + " MB."));
    if (/\.pdf$/.test(n) || file.type === "application/pdf") return extractPdf(file, prog);
    if (/\.pptx$/.test(n)) return extractPptx(file, prog);
    if (/\.docx$/.test(n)) return extractDocx(file, prog);
    if (/\.(txt|md|markdown)$/.test(n) || /^text\//.test(file.type)) return file.text().then(function (t) { return fromText(t, null); });
    if (/\.(ppt|doc)$/.test(n)) return Promise.reject(new Error(file.name + " is an older Office format. Save it as .pptx / .docx or export a PDF, then upload that."));
    return Promise.reject(new Error(file.name + " isn't a supported file. Use PDF, PowerPoint (.pptx), Word (.docx) or text."));
  }

  // ---------------------------------------------------------------- generation
  function strip(units) {   // drop page numbers and headers/footers that repeat on most pages
    var freq = {}, norm = function (t) { return clean(t).toLowerCase().replace(/\d+/g, "#"); };
    units.forEach(function (u) { var seen = {}; u.lines.forEach(function (l) { var k = norm(l); if (!seen[k]) { seen[k] = 1; freq[k] = (freq[k] || 0) + 1; } }); });
    var n = units.length;
    return units.map(function (u) {
      return {
        title: u.title,
        lines: u.lines.filter(function (l) {
          var t = clean(l); if (t.length < 4) return false;
          if (/^(page\s*)?\d+(\s*(of|\/)\s*\d+)?$/i.test(t)) return false;
          return !(n >= 4 && freq[norm(l)] >= Math.max(3, n * 0.5));
        })
      };
    });
  }

  var BAD_TERM = /^(this|that|these|those|it|its|they|there|here|which|who|what|he|she|we|you|i|also|however|but|so|and|or|if|when|while|because|since|for|in|on|at|to|of|note|example|e\.g|i\.e|source|figure|table|tip|warning|summary|objectives?|agenda|outline|references?|questions?|answers?|step|goals?|todo|remember|important|hint|reminder|why|how|where|then|thus|therefore)\b/i;
  var DEF1 = /^(.{2,70}?)\s*[:\uff1a]\s+(.{18,})$/;
  var DEF2 = /^(.{2,70}?)\s+[\u2013\u2014-]\s+(.{18,})$/;
  var DEF3 = /^(.{2,60}?)\s+(?:is|are|refers to|is defined as|are defined as|is known as|are known as|is called|are called|means|describes|represents)\s+(.{18,})$/i;
  var VERBS = "forwards|connects|translates|assigns|creates|provides|stores|filters|converts|allows|enables|controls|manages|transmits|protects|combines|lets|helps|ensures|performs|handles|receives|sends|checks|measures|tracks|divides|covers|operates|contains|requires|supports|encrypts|detects|blocks|prevents|monitors|identifies|compares|executes|translates|schedules|allocates|organizes|represents|defines|specifies|records";
  var VSET = new Set(VERBS.split("|"));
  var DEF4 = new RegExp("^(?:An?|The)\\s+((?:[A-Za-z][\\w-]*\\s+){0,2}[A-Za-z][\\w-]*)\\s+(" + VERBS + ")\\s+(.{15,})$");
  var GENERIC = /^(system|process|user|users|data|information|following|result|results|example|company|study|model|person|people|thing|way|time|first|second|next|last|main|new|other|same|number)$/i;
  function term(t, strict) {
    t = clean(t).replace(/^(an?|the)\s+/i, "").replace(/[:,;.\s]+$/, "");
    var w = t.split(/\s+/).length;
    if (t.length < 2 || t.length > 60 || w > (strict ? 4 : 7) || BAD_TERM.test(t) || /^\d/.test(t) || /[.!?]/.test(t.replace(/\b([A-Za-z]\.){1,3}/g, ""))) return null;
    if (/\b(is|are|was|were|will|can|should|must|has|have)\b/i.test(t)) return null;
    return cap(t);
  }
  function definitions(lines) {
    var found = [], seen = {};
    function add(t, d, strict, src) {
      t = term(t, strict); if (!t) return false;
      d = firstSentences(cap(clean(d)), 240);
      if (d.length < 18 || d.toLowerCase().indexOf(t.toLowerCase()) === 0 && d.length < 30) return false;
      var k = t.toLowerCase(); if (seen[k]) return false; seen[k] = 1;
      found.push({ term: t, def: d, src: src }); return true;
    }
    lines.forEach(function (l) {
      var m = l.match(DEF1) || l.match(DEF2);
      if (m && add(m[1], m[2], false, l)) return;
      sentences(l).forEach(function (s) {
        var m3 = s.match(DEF3); if (m3 && add(m3[1], m3[2], true, s)) return;
        var m4 = s.match(DEF4);
        if (m4 && !GENERIC.test(m4[1].split(/\s+/).pop()) && !GENERIC.test(m4[1])) add(m4[1], m4[2] + " " + m4[3], true, s);
      });
    });
    return found;
  }

  function keywords(text) {
    var f = {}; (text.match(/[A-Za-z][A-Za-z'-]{6,}/g) || []).forEach(function (w) {
      var k = w.toLowerCase(); if (!STOP.has(k)) f[k] = (f[k] || 0) + 1;
    });
    var arr = Object.keys(f).sort(function (a, b) { return f[b] - f[a]; });
    var multi = arr.filter(function (k) { return f[k] >= 2; });
    return { freq: f, list: (multi.length >= 8 ? multi : arr).slice(0, 120) };
  }

  function distractors(correct, pool, n) {
    var c = String(correct).toLowerCase();
    var cand = rnd(pool.filter(function (p) { return String(p).toLowerCase() !== c; }));
    var seen = {}, out = [];
    cand.sort(function (a, b) { return Math.abs(String(a).length - correct.length) - Math.abs(String(b).length - correct.length); });
    cand.slice(0, 12).forEach(function (p) { var k = String(p).toLowerCase(); if (!seen[k]) { seen[k] = 1; out.push(p); } });
    return rnd(out).slice(0, n);
  }

  var cls = function (w) { w = w.toLowerCase(); return /ing$/.test(w) ? "ing" : /ed$/.test(w) ? "ed" : /ly$/.test(w) ? "ly" : /(tion|sion|ment|ness|ity)$/.test(w) ? "abs" : /[^s]s$/.test(w) ? "s" : "base"; };
  function blankOptions(correct, pool, sentence) {
    var c = correct.toLowerCase(), stem = c.slice(0, 5), want = cls(c), low = sentence.toLowerCase();
    var isV = VSET.has(c);
    var ok = pool.filter(function (w) { var k = w.toLowerCase(); return k !== c && k.slice(0, 5) !== stem && low.indexOf(k) < 0 && cls(k) === want && VSET.has(k) === isV; });
    if (ok.length < 3) return null;
    return distractors(correct, ok, 3).map(function (x) { return /^[A-Z]/.test(correct) ? cap(x) : x; });
  }

  function generate(units) {
    units = strip(units);
    // sections for the guide
    var secs = [];
    units.forEach(function (u, i) {
      var lines = u.lines.map(clean).filter(function (l) { return l.length >= 6; }), title = u.title ? clean(u.title) : "";
      if (!lines.length && !title) return;
      if (!title) { var last = secs[secs.length - 1]; if (last && last.lines.length < 14) { last.lines = last.lines.concat(lines); return; } title = "Page " + (i + 1); }
      var prev = secs[secs.length - 1];
      if (prev && prev.title.toLowerCase() === title.toLowerCase()) prev.lines = prev.lines.concat(lines); else secs.push({ title: cut(title, 90), lines: lines });
    });
    var all = []; secs.forEach(function (s) { all = all.concat(s.lines); });
    var text = all.join(" ");
    if (text.length < 200) throw new Error("There isn't enough text to build study material from. Add more notes or a longer file.");

    // flashcards from definitions
    var defs = definitions(all).slice(0, 60);
    var cards = defs.map(function (d) { return [d.term, cut(d.def, 220)]; });
    if (cards.length < 10) {   // add "topic" cards from the section headings
      var inDef = {}; defs.forEach(function (d) { inDef[d.src] = 1; });
      secs.forEach(function (s) {
        var rest = s.lines.filter(function (l) { return !inDef[l]; });
        if (cards.length >= 30 || rest.length < 2 || /^Page \d+$/.test(s.title)) return;
        var back = rest.slice(0, 3).map(function (l) { return cut(l, 110); }).join(" \u2022 ");
        cards.push([s.title, cut(back, 260)]);
      });
    }
    var seenC = {}; cards = cards.filter(function (c) { var k = c[0].toLowerCase(); if (seenC[k]) return false; seenC[k] = 1; return true; });

    // quiz: definition questions
    var qs = [], used = {};
    defs.forEach(function (d) { used[d.src] = 1; sentences(d.src).forEach(function (x) { used[x] = 1; }); });
    var terms = defs.map(function (d) { return d.term; }), shorts = defs.map(function (d) { return cut(d.def, 110); });
    if (defs.length >= 4) {
      rnd(defs.map(function (d, i) { return i; })).slice(0, 18).forEach(function (i, n) {
        var d = defs[i];
        if (n % 2 === 0) {
          var ds = distractors(d.term, terms, 3); if (ds.length < 3) return;
          qs.push(["Which term fits this description: \u201c" + cut(d.def, 170) + "\u201d?", [d.term].concat(ds), d.term + ": " + cut(d.def, 200)]);
        } else {
          var sd = distractors(shorts[i], shorts, 3); if (sd.length < 3) return;
          qs.push(["Which statement best describes \u201c" + d.term + "\u201d?", [shorts[i]].concat(sd), d.term + ": " + cut(d.def, 200)]);
        }
      });
    }
    // quiz: fill in the blank
    var kw = keywords(text), acr = {};
    (text.match(/\b[A-Z]{2,6}\b/g) || []).forEach(function (a) { acr[a] = 1; });
    var acrList = Object.keys(acr);
    var stm = [];
    all.forEach(function (l) { sentences(l).forEach(function (s) { if (s.length >= 45 && s.length <= 180 && s.split(/\s+/).length >= 7 && !used[s] && !/_{3,}/.test(s)) stm.push(s); }); });
    var blanks = 0;
    rnd(stm).forEach(function (s) {
      if (blanks >= 14) return;
      var words = []; s.replace(/[A-Za-z][A-Za-z'-]{6,}/g, function (w, idx) { if (idx > 0 && kw.freq[w.toLowerCase()] && kw.list.indexOf(w.toLowerCase()) >= 0) words.push([w, idx]); return w; });
      var pick = null, pool = null;
      if (words.length) { words.sort(function (a, b) { return kw.freq[b[0].toLowerCase()] - kw.freq[a[0].toLowerCase()]; }); pick = words[0]; pool = kw.list; }
      else if (acrList.length >= 4) { var am = s.match(/\b[A-Z]{2,6}\b/); if (am && am.index > 0) { pick = [am[0], am.index]; pool = acrList.filter(function (k) { return s.indexOf(k) < 0 && k !== am[0]; }); } }
      if (!pick || !pool || pool.length < 3) return;
      var correct = pick[0];
      var opts = /^[A-Z]{2,}$/.test(correct) ? distractors(correct, pool, 3) : blankOptions(correct, pool, s);
      if (!opts || opts.length < 3) return;
      qs.push(["Fill in the blank: \u201c" + s.slice(0, pick[1]) + "______" + s.slice(pick[1] + correct.length) + "\u201d", [correct].concat(opts), s]);
      blanks++;
    });
    var seenQ = {}; qs = rnd(qs).filter(function (q) { if (seenQ[q[0]]) return false; seenQ[q[0]] = 1; return true; }).slice(0, 30);
    if (qs.length < 4) throw new Error("Couldn't build enough quiz questions from this text. Try a file with more definitions or longer notes.");

    // study guide + short lesson notes
    var guide = secs.slice(0, 80).map(function (s) {
      var seen = {}, pts = [];
      s.lines.forEach(function (l) { var k = l.toLowerCase(); if (!seen[k] && pts.length < 10) { seen[k] = 1; pts.push(firstSentences(l, 240)); } });
      return { h: s.title, pts: pts };
    }).filter(function (g) { return g.pts.length; });
    var notes = [];
    guide.forEach(function (g) { if (notes.length < 8 && !/^Page \d+$/.test(g.h)) notes.push(g.h + ": " + cut(g.pts[0], 170)); });
    if (!notes.length) guide.slice(0, 6).forEach(function (g) { notes.push(cut(g.pts[0], 200)); });
    return { cards: cards, q: qs, guide: guide, notes: notes, defs: defs.length };
  }

  // ---------------------------------------------------------------- saving and registering subjects
  var KEY = "sg_subjects";
  function mk(o) {   // o holds raw strings; escape everything that ends up inside innerHTML
    var e = function (x) { return esc(x); };
    return {
      id: o.id, created: o.created, custom: true,
      name: e(o.name), field: e(o.field), tag: e(cut(o.name, 22)), sub: e(o.sub), icon: o.icon, color: o.color,
      notes: o.notes.map(e),
      q: o.q.map(function (q) { return [e(q[0]), q[1].map(e), e(q[2])]; }),
      cards: o.cards.map(function (c) { return [e(c[0]), e(c[1])]; }),
      guide: o.guide.map(function (g) { return { h: e(g.h), pts: g.pts.map(e) }; })
    };
  }
  function register(c) { SUBJECTS[c.id] = { name: c.name, tag: c.tag, sub: c.sub, icon: c.icon, color: c.color, notes: c.notes, q: c.q, src: c.q, cards: c.cards, field: c.field, guide: c.guide, custom: true, id: c.id, created: c.created }; }
  function persist() {
    var arr = Object.keys(SUBJECTS).filter(function (k) { return SUBJECTS[k].custom; }).map(function (k) {
      var s = SUBJECTS[k]; return { id: s.id, created: s.created, custom: true, name: s.name, field: s.field, tag: s.tag, sub: s.sub, icon: s.icon, color: s.color, notes: s.notes, q: s.src, cards: s.cards, guide: s.guide };
    });
    put(KEY, arr);
  }
  function refreshLanding() {
    var g = $("#subjectGrid"); if (!g) return;
    g.innerHTML = Object.keys(SUBJECTS).map(function (k) {
      var s = SUBJECTS[k];
      return '<button class="sub" data-start="' + k + '"><div class="ic" style="background:' + s.color + '">' + ic(s.icon, 22) + "</div><h3>" + s.name + "</h3><p>" + s.sub + '</p><div class="meta"><span>' + s.q.length + " questions</span><span>+" + s.q.length * 8 + " XP</span></div></button>";
    }).join("");
  }
  (get(KEY, []) || []).forEach(function (c) { if (c && c.id && !SUBJECTS[c.id]) register(c); });
  refreshLanding();

  // ---------------------------------------------------------------- courses (groups), edits
  var un = function (t) { return String(t).replace(/&#(\d+);/g, function (m, c) { return String.fromCharCode(c); }); };
  var human = function (n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; };
  function groups() {
    var g = Object.create(null), order = [];
    Object.keys(SUBJECTS).forEach(function (k) { var f = SUBJECTS[k].field || "My subjects"; if (!g[f]) { g[f] = []; order.push(f); } g[f].push(k); });
    return order.map(function (f) { return { field: f, keys: g[f] }; });
  }
  function stats(keys) {
    var q = 0, c = 0; keys.forEach(function (k) { q += SUBJECTS[k].q.length; c += (SUBJECTS[k].cards || []).length; });
    return keys.length + (keys.length === 1 ? " subject" : " subjects") + " \u00b7 " + q + " questions \u00b7 " + c + " flashcards";
  }
  function saveEdits(k) {   // built-in subjects keep their edits in sg_edits, custom ones are saved with the subject
    var s = SUBJECTS[k];
    if (s.custom) persist(); else { var e = get("sg_edits", {}); e[k] = { name: s.name, field: s.field }; put("sg_edits", e); }
  }
  function setName(k, raw) { var s = SUBJECTS[k], n = cut(String(raw).trim(), 60); if (!n) return; s.name = esc(n); if (s.custom) s.tag = esc(cut(n, 22)); saveEdits(k); }
  function setField(k, raw) { var f = cut(String(raw).trim(), 30) || "My subjects"; SUBJECTS[k].field = esc(f); saveEdits(k); }
  var edits = get("sg_edits", {});
  Object.keys(edits).forEach(function (k) { var e = edits[k], s = SUBJECTS[k]; if (s && !s.custom && e) { if (e.name) s.name = e.name; if (e.field) s.field = e.field; } });
  refreshLanding();

  // ---------------------------------------------------------------- the Subjects page
  var pending = [], busy = false, guideKey = null, guideCourse = null, fresh = null;

  function cardHtml(k, s) {
    var tc = s.cards ? s.cards.length : 0;
    return '<div class="scard' + (fresh === k ? " fresh" : "") + '" data-id="' + k + '"><div class="sch"><div class="ic" style="background:' + s.color + '">' + ic(s.icon, 20) + "</div><div><h3>" + s.name + "</h3><p>" + s.q.length + " questions \u00b7 " + tc + " flashcards</p></div></div>" +
      (s.custom ? "" : '<span class="tag">' + s.tag + "</span>") +
      '<div class="sact3"><button class="btn sm" data-start="' + k + '">Quiz</button><button class="btn ghost sm" data-act="cards" data-k="' + k + '">Cards</button><button class="btn ghost sm" data-act="guide" data-k="' + k + '">Guide</button></div>' +
      '<div class="smore"><button class="lnk" data-act="edit" data-k="' + k + '">Edit</button>' + (s.custom ? '<button class="lnk bad" data-act="del" data-k="' + k + '">Delete</button>' : "") + "</div></div>";
  }
  function editHtml(k, s) {
    return '<div class="scard editing" data-id="' + k + '"><label>Subject name<input class="en" value="' + s.name + '" maxlength="60"></label><label>Course<input class="ef" value="' + s.field + '" maxlength="30"></label>' +
      '<div class="sact"><button class="btn sm" data-act="save" data-k="' + k + '">Save</button><button class="btn ghost sm" data-act="cancel" data-k="' + k + '">Cancel</button></div></div>';
  }
  function ghdr(i, g) {
    return '<div class="ghdr" data-gi="' + i + '"><div><h2>' + g.field + "</h2><span>" + stats(g.keys) + '</span></div><button class="lnk" data-act="gedit" data-gi="' + i + '">Rename course</button></div>';
  }
  function gedit(i, g) {
    return '<div class="ghdr editing" data-gi="' + i + '"><label>Course name<input class="gf" value="' + g.field + '" maxlength="30"></label><div class="sact"><button class="btn sm" data-act="gsave" data-gi="' + i + '">Save</button><button class="btn ghost sm" data-act="gcancel" data-gi="' + i + '">Cancel</button></div></div>';
  }

  window.subjectsView = function () {
    var gs = groups();
    $("#main").innerHTML =
      '<div class="head"><div><div class="eyebrow">' + ic("spark", 14) + "Subjects</div><h1>Your subjects</h1><p>Add your own notes and Study Game builds flashcards, a quiz and a study guide.</p></div>" + pill() + "</div>" +
      '<div class="panel addbox"><h3>Add a subject</h3><p class="mut">Upload PDF, PowerPoint (.pptx), Word (.docx) or text files. They\u2019re read on your device and never uploaded.</p>' +
      '<div class="f"><label>Subject name<input id="sname" maxlength="60" placeholder="e.g. Networking basics"></label><label>Course or class (optional)<input id="sfield" maxlength="30" placeholder="e.g. ITP 133"></label></div>' +
      '<label class="dz" id="dz" tabindex="0"><input type="file" id="sfiles" multiple accept=".pdf,.pptx,.docx,.txt,.md,application/pdf" hidden>' + ic("plus", 26) + "<b>Tap to choose files</b><small>or drop them here \u00b7 PDF, PPTX, DOCX, TXT</small></label>" +
      '<div class="flist" id="flist"></div>' +
      '<details class="paste"><summary>Or paste your notes</summary><textarea id="spaste" rows="6" placeholder="Paste text here. Lines like \u201cTerm: meaning\u201d become flashcards."></textarea></details>' +
      '<div class="row end" style="margin-top:1rem;align-items:center;gap:1rem"><span class="gstat" id="gstat" role="status"></span><button class="btn" id="gen">Create subject</button></div>' +
      '<div class="bar gbar hidden" id="gbar"><i style="width:0"></i></div>' +
      '<p class="mut small" style="margin-top:.8rem">Questions are built automatically from your text, so skim them for mistakes. Scanned PDFs need to be text-based.</p></div>' +
      gs.map(function (g, i) { return '<div class="sgroup">' + ghdr(i, g) + '<div class="sgrid">' + g.keys.map(function (k) { return cardHtml(k, SUBJECTS[k]); }).join("") + "</div></div>"; }).join("");
    fresh = null; bindAdd(); drawFiles();
  };

  function drawFiles() {
    var el = $("#flist"); if (!el) return;
    el.innerHTML = pending.map(function (f, i) { return '<span class="fchip">' + esc(f.name) + " \u00b7 " + human(f.size) + '<button type="button" data-rm="' + i + '" aria-label="Remove ' + esc(f.name) + '">\u00d7</button></span>'; }).join("");
  }
  function status(msg, bad) { var s = $("#gstat"); if (s) { s.textContent = msg || ""; s.classList.toggle("bad", !!bad); } }
  function progress(msg, frac) { status(msg); var b = $("#gbar"); if (b) { b.classList.remove("hidden"); b.firstElementChild.style.width = Math.round(Math.max(0.04, Math.min(1, frac || 0)) * 100) + "%"; } }

  function bindAdd() {
    var dz = $("#dz"), inp = $("#sfiles");
    inp.onchange = function () { pending = pending.concat([].slice.call(inp.files)); inp.value = ""; drawFiles(); };
    ["dragenter", "dragover"].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (t) { dz.addEventListener(t, function (e) { e.preventDefault(); dz.classList.remove("over"); }); });
    dz.addEventListener("drop", function (e) { pending = pending.concat([].slice.call(e.dataTransfer.files)); drawFiles(); });
    dz.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inp.click(); } };
    $("#flist").onclick = function (e) { var b = e.target.closest("[data-rm]"); if (b) { pending.splice(+b.dataset.rm, 1); drawFiles(); } };
    $("#gen").onclick = create;
  }

  async function create() {
    if (busy) return;
    var name = $("#sname").value.trim(), field = $("#sfield").value.trim(), pasted = $("#spaste").value;
    if (!pending.length && pasted.trim().length < 80) { status("Choose a file or paste some notes first.", true); return; }
    if (!name) name = pending.length ? pending[0].name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") : "My notes";
    busy = true; $("#gen").disabled = true; status("Starting\u2026");
    try {
      var units = [];
      for (var i = 0; i < pending.length; i++) units = units.concat(await extract(pending[i], progress));
      if (pasted.trim()) units = units.concat(fromText(pasted, "Pasted notes"));
      progress("Building flashcards and quiz\u2026", 0.97); await tick();
      var g = generate(units), n = Object.keys(SUBJECTS).filter(function (k) { return SUBJECTS[k].custom; }).length;
      var c = mk({
        id: "c" + Date.now().toString(36), created: Date.now(), name: cut(name, 60), field: field || "My subjects",
        sub: g.cards.length + " flashcards, " + g.q.length + " questions", icon: ICONS[n % ICONS.length], color: COLORS[n % COLORS.length],
        notes: g.notes, q: g.q, cards: g.cards, guide: g.guide
      });
      register(c); persist(); refreshLanding(); pending = []; fresh = c.id;
      toast("Created: " + g.cards.length + " flashcards, " + g.q.length + " questions");
      window.subjectsView();
      var el = $('.scard[data-id="' + c.id + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (err) {
      status(err && err.message ? err.message : "Something went wrong reading that file.", true);
      var b = $("#gbar"); if (b) b.classList.add("hidden");
      $("#gen").disabled = false;
    }
    busy = false;
  }

  // ---------------------------------------------------------------- buttons on cards, course headers and the guide
  function swap(sel, html) { var el = $(sel); if (!el) return null; var t = document.createElement("div"); t.innerHTML = html; var n = t.firstElementChild; el.replaceWith(n); return n; }
  function afterEdit() { refreshLanding(); window.subjectsView(); }
  function saveCard(k) {
    var c = $('.scard[data-id="' + k + '"]'); if (!c) return;
    var n = c.querySelector(".en"), f = c.querySelector(".ef");
    if (n && n.value.trim()) setName(k, n.value);
    if (f) setField(k, f.value);
    toast("Saved"); afterEdit();
  }
  function saveGroup(i) {
    var g = groups()[i], h = $('.ghdr[data-gi="' + i + '"] .gf'); if (!g || !h) return;
    g.keys.forEach(function (k) { setField(k, h.value); });
    toast("Course renamed"); afterEdit();
  }
  document.addEventListener("click", function (e) {   // capture phase: reset the guide filter before the nav button renders
    if (e.target.closest(".side [data-view=guide]")) { guideKey = null; guideCourse = null; }
  }, true);
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.dataset.act, k = b.dataset.k, s = SUBJECTS[k], gi = b.dataset.gi;
    if (act === "all") { guideKey = null; guideCourse = null; setView("guide"); return; }
    if (act === "gcourse") { guideKey = null; guideCourse = gi === "" || gi === undefined ? null : groups()[+gi].field; setView("guide"); return; }
    if (act === "open" || act === "close") { $$(".gdet").forEach(function (d) { d.open = act === "open"; }); return; }
    if (act === "gedit") { var g = groups()[+gi]; var n = swap('.ghdr[data-gi="' + gi + '"]', gedit(+gi, g)); if (n) n.querySelector("input").focus(); return; }
    if (act === "gcancel") { swap('.ghdr[data-gi="' + gi + '"]', ghdr(+gi, groups()[+gi])); return; }
    if (act === "gsave") { saveGroup(+gi); return; }
    if (!s) return;
    if (act === "edit") { var m = swap('.scard[data-id="' + k + '"]', editHtml(k, s)); if (m) m.querySelector("input").focus(); }
    else if (act === "cancel") swap('.scard[data-id="' + k + '"]', cardHtml(k, s));
    else if (act === "save") saveCard(k);
    else if (act === "cards") { S.key = k; S.card = 0; S.flip = false; S.started = false; setView("cards"); }
    else if (act === "guide") { guideKey = k; guideCourse = null; setView("guide"); }
    else if (act === "del") {
      if (!confirm("Delete \u201c" + un(s.name) + "\u201d and its flashcards and quiz?")) return;
      delete SUBJECTS[k]; persist(); refreshLanding();
      if (!SUBJECTS[S.key]) { S.key = "t1"; S.started = false; }
      if (guideKey === k) guideKey = null;
      toast("Subject deleted"); window.subjectsView();
    }
  });
  document.addEventListener("keydown", function (e) {
    var el = e.target; if (!el || el.tagName !== "INPUT") return;
    var card = el.closest(".scard.editing"), hd = el.closest(".ghdr.editing");
    if (e.key === "Enter") { e.preventDefault(); if (card) saveCard(card.dataset.id); else if (hd) saveGroup(+hd.dataset.gi); }
    else if (e.key === "Escape") { if (card) swap('.scard[data-id="' + card.dataset.id + '"]', cardHtml(card.dataset.id, SUBJECTS[card.dataset.id])); else if (hd) swap('.ghdr[data-gi="' + hd.dataset.gi + '"]', ghdr(+hd.dataset.gi, groups()[+hd.dataset.gi])); }
  });

  // ---------------------------------------------------------------- study guide: by course, one collapsible block per subject
  function ul(items) { return '<ul style="padding-left:1.1rem;line-height:1.65">' + items.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>"; }
  function terms(s) { return s.cards.map(function (c) { return "<b>" + c[0] + ":</b> " + c[1]; }); }
  function guideBody(s) {
    if (!s.guide) return (s.notes.length ? "<h4>Key points</h4>" + ul(s.notes) : "") + (s.cards.length ? "<h4>Key terms</h4>" + ul(terms(s)) : "");
    return s.guide.map(function (g) { return "<h4>" + g.h + "</h4>" + ul(g.pts); }).join("") + (s.cards.length ? "<h4>Key terms</h4>" + ul(terms(s)) : "");
  }
  function gdet(k, open) {
    var s = SUBJECTS[k], secs = s.guide ? s.guide.length : s.notes.length;
    return '<details class="panel gdet"' + (open ? " open" : "") + '><summary><span class="ic" style="background:' + s.color + '">' + ic(s.icon, 18) + '</span><span class="gt"><b>' + s.name + "</b><small>" + (s.custom ? "" : s.tag + " \u00b7 ") + secs + (s.guide ? " sections" : " key points") + " \u00b7 " + s.cards.length + ' terms</small></span><button class="lnk" data-act="guide" data-k="' + k + '">Only this</button></summary><div class="gbody">' + guideBody(s) + "</div></details>";
  }
  window.guide = function () {
    var one = guideKey && SUBJECTS[guideKey] ? guideKey : null, gs = groups();
    if (guideCourse && !gs.some(function (g) { return g.field === guideCourse; })) guideCourse = null;
    var shown = gs.filter(function (g) { return one ? g.keys.indexOf(one) >= 0 : !guideCourse || g.field === guideCourse; });
    var many = !one && shown.reduce(function (n, g) { return n + g.keys.length; }, 0) > 1;
    var chipsHtml = '<div class="cta gchips"><button class="btn sm' + (one || guideCourse ? " ghost" : "") + '" data-act="all">All</button>' +
      gs.map(function (g, i) { return '<button class="btn sm' + (!one && guideCourse === g.field ? "" : " ghost") + '" data-act="gcourse" data-gi="' + i + '">' + g.field + "</button>"; }).join("") + "</div>";
    $("#main").innerHTML = head(one ? SUBJECTS[one].name : "Study guide", one ? "Study guide for this subject." : "Pick a course, then open a subject.") + chipsHtml +
      (one ? '<div class="cta"><button class="btn sm" data-start="' + one + '">Start quiz</button><button class="btn ghost sm" data-act="gcourse" data-gi="' + gs.findIndex(function (g) { return g.keys.indexOf(one) >= 0; }) + '">Show this course</button></div>' : "") +
      (many ? '<div class="gtools"><button class="lnk" data-act="open">Expand all</button><button class="lnk" data-act="close">Collapse all</button></div>' : "") +
      shown.map(function (g) {
        return '<div class="sgroup"><div class="ghdr"><div><h2>' + g.field + "</h2><span>" + stats(g.keys) + '</span></div></div><div class="gstack">' +
          (one ? gdet(one, true) : g.keys.map(function (k) { return gdet(k, !many); }).join("")) + "</div></div>";
      }).join("");
  };

  // ---------------------------------------------------------------- practice: subjects grouped by course
  window.practice = function () {
    $("#main").innerHTML = '<div class="head"><div><div class="eyebrow">' + ic("target", 14) + "Practice</div><h1>Pick a subject</h1><p>Start a fresh quiz round.</p></div>" + pill() + "</div>" +
      groups().map(function (g) {
        return '<div class="sgroup"><div class="ghdr"><div><h2>' + g.field + "</h2><span>" + stats(g.keys) + '</span></div></div><div class="subjects">' +
          g.keys.map(function (k) {
            var s = SUBJECTS[k];
            return '<button class="sub" data-start="' + k + '"><div class="ic" style="background:' + s.color + '">' + ic(s.icon, 22) + "</div><h3>" + s.name + "</h3><p>" + s.sub + '</p><div class="meta"><span>' + s.q.length + " questions</span><span>+" + s.q.length * 8 + " XP</span></div></button>";
          }).join("") + "</div></div>";
      }).join("");
  };

  // header shows the current subject's course
  var lab = $(".prop strong");
  function course() { var s = SUBJECTS[S.key]; if (lab) lab.textContent = (s && s.field ? un(s.field) : "Study Game"); }
  new MutationObserver(course).observe($("#main"), { childList: true }); course();

  window.SGGen = { generate: generate, fromText: fromText, extract: extract };   // handy for testing
})();