/* Bay 6 Disciples · Articles of Faith · Temple Ring Challenge (Jan 1, 2027).
   Routes (handled by cleanup.js): #/<band>/aof, #/<band>/aof/path, #/<band>/aof/quiz,
   #/<band>/aof/ring, #/<band>/aof/<n>, #/<band>/aof/<n>-<learn|order|fill|scramble|letters>.
   Progress is saved on this phone in localStorage, per child profile. */
(function () {
  "use strict";
  var PREFIX = "bay6disciples";
  var ARTICLES = window.B6D_AOF || [];
  var GAMES = [
    { id: "order", icon: "\ud83e\udde9", title: "Tap in Order", sub: "Put the phrases in order", step: 1 },
    { id: "fill", icon: "\u270f\ufe0f", title: "Missing Words", sub: "3 levels, more blanks each time", step: 2 },
    { id: "scramble", icon: "\ud83d\udd00", title: "Word Scramble", sub: "Unscramble the letters", step: 3 },
    { id: "letters", icon: "\ud83c\udf1f", title: "First Letters", sub: "Say it from the first letters", step: 4 }
  ];
  var HINTS = {
    little: "Ages 4\u20137: more words are shown to help you.",
    primary: "Ages 8\u201311: some words are shown to help you.",
    youth: "Ages 12\u201317: fewer hints, for a bigger challenge."
  };

  // ---------- storage ----------
  function get(k, d) { try { var v = localStorage.getItem(PREFIX + ":" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(PREFIX + ":" + k, JSON.stringify(v)); } catch (e) {} }
  function kidKey() {
    var p = get("ward-profiles", { profiles: [], activeId: "" });
    var a = p && Array.isArray(p.profiles) ? p.profiles.filter(function (x) { return x.id === p.activeId; })[0] : null;
    return a ? a.id : "guest";
  }
  function load() { var s = get("aof:" + kidKey(), null); if (!s || typeof s !== "object") s = {}; s.a = s.a || {}; return s; }
  function save(s) { set("aof:" + kidKey(), s); }
  function rec(s, n) { s.a[n] = s.a[n] || {}; return s.a[n]; }
  function mastered(s, n) { var r = s.a[n]; return !!(r && r.letters); }
  function passed(s, n) { var r = s.a[n]; return !!(r && r.passed); }
  function countWhere(fn) { var s = load(), c = 0; for (var n = 1; n <= 13; n++) if (fn(s, n)) c++; return c; }
  function masteredCount() { return countWhere(mastered); }
  function passedCount() { return countWhere(passed); }
  function summary() { return { mastered: masteredCount(), passed: passedCount() }; }

  function awardBoard() {
    var B = window.B6D;
    if (B && typeof B.award === "function") B.award("articles");
  }

  // ---------- helpers ----------
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }
  function go(band, extra) { location.hash = "#/" + band + "/aof" + (extra ? "/" + extra : ""); }
  function backBtn() {
    var B = window.B6D;
    if (B && typeof B.backBtn === "function") return B.backBtn();
    return h("button", { type: "button", class: "b6-back", "aria-label": "Back", onclick: function () { history.back(); } }, [h("span", { "aria-hidden": "true", text: "\u2190" }), " Back"]);
  }
  function ageBar(band, extra) {
    var B = window.B6D;
    return B && typeof B.ageBar === "function" ? B.ageBar(band, "aof", extra) : null;
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function shuffledDifferent(arr) {
    if (arr.length < 2) return arr.slice();
    for (var k = 0; k < 12; k++) { var s = shuffle(arr); if (s.join("\u0001") !== arr.join("\u0001")) return s; }
    return arr.slice().reverse();
  }
  function article(n) { return ARTICLES.filter(function (a) { return a.n === n; })[0] || null; }
  // tokens: words keep their trailing/leading punctuation separately
  function tokenize(text) {
    return text.split(/\s+/).filter(Boolean).map(function (tok) {
      var m = tok.match(/^([^\p{L}]*)([\p{L}][\p{L}\u2019'\-]*)(.*)$/u);
      if (!m) return { pre: "", word: tok, post: "", isWord: false };
      return { pre: m[1], word: m[2], post: m[3], isWord: true };
    });
  }
  function norm(w) { return String(w || "").toLowerCase().replace(/[\u2019']/g, "'"); }
  function joinPhrases(list) {
    var out = "";
    list.forEach(function (p, i) { out += (i && !/\u2014$/.test(list[i - 1]) ? " " : "") + p; });
    return out;
  }
  function hashSeed(str) { var x = 7; for (var i = 0; i < str.length; i++) x = (x * 31 + str.charCodeAt(i)) >>> 0; return x; }
  function seededOrder(len, seed) {
    var idx = []; for (var i = 0; i < len; i++) idx.push(i);
    var x = seed || 1;
    for (var j = len - 1; j > 0; j--) { x = (x * 1103515245 + 12345) >>> 0; var k = x % (j + 1); var t = idx[j]; idx[j] = idx[k]; idx[k] = t; }
    return idx;
  }

  // ---------- read aloud (only when tapped) ----------
  var canSpeak = typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
  function stopSpeak() { if (canSpeak) { try { window.speechSynthesis.cancel(); } catch (e) {} } }
  function listenBtn(text, label) {
    if (!canSpeak) return null;
    var btn = h("button", { type: "button", class: "aof-listen", "aria-pressed": "false" }, [h("span", { "aria-hidden": "true", text: "\ud83d\udd0a" }), h("span", { class: "aof-listen-label", text: label || "Listen" })]);
    btn.addEventListener("click", function () {
      var speaking = btn.getAttribute("aria-pressed") === "true";
      stopSpeak();
      if (speaking) { setListen(btn, false); return; }
      try {
        var u = new SpeechSynthesisUtterance(text.replace(/\u2014/g, ", "));
        u.lang = "en-US"; u.rate = 0.85; u.pitch = 1;
        u.onend = function () { setListen(btn, false); };
        u.onerror = function () { setListen(btn, false); };
        setListen(btn, true);
        window.speechSynthesis.speak(u);
      } catch (e) { setListen(btn, false); }
    });
    return btn;
  }
  function setListen(btn, on) {
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    var l = btn.querySelector(".aof-listen-label");
    if (l) l.textContent = on ? "Stop" : "Listen";
  }
  window.addEventListener("hashchange", stopSpeak);

  // ---------- gentle celebration ----------
  function sparkle(target) {
    if (!target) return;
    target.classList.remove("aof-pop");
    void target.offsetWidth;
    target.classList.add("aof-pop");
  }

  // ---------- progress updates ----------
  function markGame(n, game, level) {
    var s = load(), r = rec(s, n), first = false;
    if (game === "fill") r.fill = Math.max(r.fill || 0, level || 1);
    else r[game] = true;
    if (game === "letters" && !r.lettersAwarded) { r.lettersAwarded = true; first = true; }
    save(s);
    if (first) awardBoard();
    return s;
  }
  function setPassed(n, val) {
    var s = load(), r = rec(s, n);
    r.passed = !!val;
    save(s);
    if (val) awardBoard();
    if (val && passedCount() === 13 && !s.celebrated) { go(location.hash.split("/")[1] || "primary", "ring"); return true; }
    return false;
  }

  // ---------- screens ----------
  function frame(main, band, extra, kids) {
    stopSpeak();
    main.replaceChildren();
    main.classList.add("b6-main");
    main.classList.remove("b6-home");
    main.append(backBtn());
    var bar = ageBar(band, extra);
    if (bar) main.append(bar);
    kids.forEach(function (k) { if (k) main.append(k); });
  }

  function templeSVG(lit) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 120 120");
    svg.setAttribute("class", "aof-temple" + (lit ? " lit" : ""));
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", lit ? "Temple, all 13 passed off" : "Temple");
    svg.innerHTML = '<circle cx="60" cy="62" r="56" fill="#fffdf8" stroke="#d4af37" stroke-width="3"/>' +
      '<path d="M60 8v14" stroke="#b8922a" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="60" cy="7" r="3.5" fill="#d4af37"/>' +
      '<path d="M52 40l8-18 8 18z" fill="#d4af37"/>' +
      '<rect x="50" y="40" width="20" height="14" fill="#f1d36b" stroke="#b8922a" stroke-width="1.5"/>' +
      '<path d="M30 60l30-8 30 8z" fill="#0b6e3d"/>' +
      '<rect x="32" y="60" width="56" height="44" rx="2" fill="#f7f1e1" stroke="#b8922a" stroke-width="2"/>' +
      '<rect x="53" y="80" width="14" height="24" rx="6" fill="#0b6e3d"/>' +
      '<rect x="38" y="68" width="9" height="14" rx="2" fill="#d4af37"/>' +
      '<rect x="73" y="68" width="9" height="14" rx="2" fill="#d4af37"/>' +
      '<path d="M26 104h68" stroke="#0b6e3d" stroke-width="4" stroke-linecap="round"/>';
    return svg;
  }

  function renderHome(main, band) {
    var s = load();
    var m = masteredCount(), p = passedCount();
    var head = h("section", { class: "aof-hero" }, [
      h("div", { class: "aof-hero-icon", "aria-hidden": "true", text: "\ud83d\udcdc" }),
      h("h1", { class: "b6-h1 aof-title", text: "Articles of Faith" }),
      h("p", { class: "aof-hero-sub", text: "\u2b50 Temple Ring Challenge" }),
      h("p", { class: "aof-hero-text", text: "Learn all 13 Articles of Faith. Play the games, then say each one to a parent or teacher." }),
      h("div", { class: "aof-hero-counts" }, [
        h("span", { text: "\u2b50 " + m + " of 13 mastered" }),
        h("span", { text: "\u2713 " + p + " of 13 passed off" })
      ])
    ]);
    var pathBtn = h("button", { type: "button", class: "aof-path-link", onclick: function () { go(band, "path"); } }, [
      h("span", { class: "aof-path-mini", "aria-hidden": "true" }, miniStones(s)),
      h("span", { class: "aof-path-link-text" }, [h("b", { text: "Temple Ring Path" }), h("span", { text: "See your steps to the temple \u2192" })])
    ]);
    var grid = h("div", { class: "aof-list" });
    ARTICLES.forEach(function (a) {
      var r = s.a[a.n] || {};
      var done = ["learn", "order", "fill", "scramble", "letters"].filter(function (g) { return g === "fill" ? (r.fill || 0) >= 3 : !!r[g]; }).length;
      grid.append(h("button", { type: "button", class: "aof-item" + (r.letters ? " mastered" : ""), "data-article": String(a.n), onclick: function () { go(band, String(a.n)); } }, [
        h("span", { class: "aof-num", "aria-hidden": "true", text: String(a.n) }),
        h("span", { class: "aof-item-text" }, [
          h("b", { text: "Article " + a.n }),
          h("span", { text: a.title }),
          h("span", { class: "aof-dots", "aria-label": done + " of 5 parts done" }, [0, 1, 2, 3, 4].map(function (i) { return h("i", { class: i < done ? "on" : "" }); }))
        ]),
        h("span", { class: "aof-item-marks", "aria-hidden": "true" }, [
          r.letters ? h("span", { class: "aof-star", text: "\u2b50" }) : null,
          r.passed ? h("span", { class: "aof-passed", text: "\u2713" }) : null
        ])
      ]));
    });
    var quiz = h("button", { type: "button", class: "aof-quiz-link", onclick: function () { go(band, "quiz"); } }, [
      h("span", { "aria-hidden": "true", text: "\u2753" }),
      h("span", {}, [h("b", { text: "Which Article Is This?" }), h("span", { text: "A quick matching quiz" })])
    ]);
    frame(main, band, "", [head, pathBtn, h("h2", { class: "b6-h2", text: "Pick an article" }), grid, quiz,
      p === 13 ? h("button", { type: "button", class: "b6-btn gold big", text: "\ud83c\udfdb\ufe0f See my temple ring celebration", onclick: function () { go(band, "ring"); } }) : null]);
  }
  function miniStones(s) {
    var out = [];
    for (var n = 1; n <= 13; n++) out.push(h("i", { class: (passed(s, n) ? "passed" : "") + (mastered(s, n) ? " star" : "") }));
    out.push(h("i", { class: "temple" + (passedCount() === 13 ? " lit" : ""), text: "\ud83c\udfdb\ufe0f" }));
    return out;
  }

  function renderArticle(main, band, n) {
    var a = article(n);
    if (!a) { go(band); return; }
    var s = load(), r = s.a[n] || {};
    var head = h("section", { class: "aof-ahead" }, [
      h("p", { class: "b6-kicker", text: "Article of Faith " + n + " of 13" }),
      h("h1", { class: "b6-h1 aof-title", text: a.icon + " " + a.title }),
      h("p", { class: "aof-status" }, [
        h("span", { class: r.letters ? "on" : "", text: r.letters ? "\u2b50 Mastered" : "\u2606 Not mastered yet" }),
        h("span", { class: r.passed ? "on" : "", text: r.passed ? "\u2713 Passed off" : "Not passed off yet" })
      ])
    ]);
    var list = h("div", { class: "aof-games" });
    list.append(gameRow(band, n, { id: "learn", icon: "\ud83d\udcd6", title: "Learn", sub: "Read it, hear it, and learn what it means" }, !!r.learn, ""));
    GAMES.forEach(function (g) {
      var done = g.id === "fill" ? (r.fill || 0) >= 3 : !!r[g.id];
      var sub = g.id === "fill" && r.fill ? g.sub + " \u00b7 level " + r.fill + " done" : g.sub;
      list.append(gameRow(band, n, { id: g.id, icon: g.icon, title: g.title, sub: sub, step: g.step }, done, "Step " + g.step));
    });
    var pass = passCard(band, n, r);
    var nav = h("div", { class: "b6-row aof-nav" }, [
      n > 1 ? h("button", { type: "button", class: "b6-btn plain", text: "\u2190 Article " + (n - 1), onclick: function () { go(band, String(n - 1)); } }) : null,
      n < 13 ? h("button", { type: "button", class: "b6-btn plain", text: "Article " + (n + 1) + " \u2192", onclick: function () { go(band, String(n + 1)); } }) : null
    ]);
    frame(main, band, String(n), [head, list, pass, nav]);
  }
  function gameRow(band, n, g, done, step) {
    return h("button", { type: "button", class: "aof-game" + (done ? " done" : ""), "data-game": g.id, onclick: function () { go(band, n + "-" + g.id); } }, [
      h("span", { class: "aof-game-icon", "aria-hidden": "true", text: g.icon }),
      h("span", { class: "aof-game-text" }, [step ? h("small", { text: step }) : null, h("b", { text: g.title }), h("span", { text: g.sub })]),
      h("span", { class: "aof-game-mark", "aria-label": done ? "Done" : "Not done yet", text: done ? "\u2713" : "\u203a" })
    ]);
  }
  function passCard(band, n, r) {
    var card = h("section", { class: "aof-pass" + (r.passed ? " done" : "") }, [
      h("h2", { class: "b6-h2", text: "Say it to a parent or teacher" }),
      h("p", { text: "When you can say Article " + n + " from memory, a parent or teacher taps the button." })
    ]);
    if (r.passed) {
      card.append(h("p", { class: "aof-pass-done", text: "\u2713 Passed off!" }));
      card.append(h("button", { type: "button", class: "aof-undo", text: "Undo", onclick: function () { setPassed(n, false); renderArticle(main_of(card), band, n); } }));
    } else {
      card.append(h("button", { type: "button", class: "b6-btn gold big aof-pass-btn", text: "Passed off \u2713", onclick: function () {
        if (!setPassed(n, true)) { renderArticle(main_of(card), band, n); }
      } }));
    }
    return card;
  }
  function main_of(el) { return el.closest("main") || document.querySelector("#app main.main"); }

  function renderLearn(main, band, n) {
    var a = article(n);
    if (!a) { go(band); return; }
    var s = load(); rec(s, n).learn = true; save(s);
    var card = h("section", { class: "aof-learn" }, [
      h("p", { class: "b6-kicker", text: "Article of Faith " + n }),
      h("p", { class: "aof-learn-text", text: a.text }),
      listenBtn(a.text, "Listen"),
      h("div", { class: "aof-meaning" }, [
        h("b", { text: "What it means" }),
        h("p", { text: a.meaning[band] || a.meaning.primary })
      ]),
      h("p", { class: "aof-ref", text: "Articles of Faith 1:" + n })
    ]);
    frame(main, band, n + "-learn", [card,
      h("h2", { class: "b6-h2", text: "Now practice" }),
      gameRow(band, n, { id: "order", icon: GAMES[0].icon, title: GAMES[0].title, sub: GAMES[0].sub, step: 1 }, !!(s.a[n] || {}).order, "Step 1"),
      h("button", { type: "button", class: "b6-btn plain big", text: "All games for Article " + n, onclick: function () { go(band, String(n)); } })
    ]);
  }

  function gameHead(n, title, hint) {
    return h("div", { class: "aof-ghead" }, [
      h("p", { class: "b6-kicker", text: "Article of Faith " + n }),
      h("h1", { class: "b6-h1 aof-title", text: title }),
      hint ? h("p", { class: "aof-hint", text: hint }) : null
    ]);
  }

  function winCard(band, n, msg, nextExtra, nextLabel) {
    var s = load(), r = s.a[n] || {};
    var card = h("section", { class: "b6-win aof-win" }, [
      h("div", { class: "b6-win-stars", "aria-hidden": "true", text: "\u2b50\u2b50\u2b50" }),
      h("h2", { text: "You did it!" }),
      h("p", { class: "b6-take", text: msg }),
      r.letters ? h("p", { class: "aof-mastered-note", text: "\u2b50 Article " + n + " mastered!" }) : null,
      nextExtra ? h("button", { type: "button", class: "b6-btn gold", text: nextLabel, onclick: function () { go(band, nextExtra); } }) : null,
      h("button", { type: "button", class: "b6-btn", text: "Article " + n + " games", onclick: function () { go(band, String(n)); } }),
      h("button", { type: "button", class: "b6-btn plain", text: "Temple Ring Path", onclick: function () { go(band, "path"); } })
    ]);
    sparkle(card);
    setTimeout(function () { card.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 30);
    return card;
  }

  // (a) Tap the phrases in order
  function renderOrder(main, band, n) {
    var a = article(n);
    if (!a) { go(band); return; }
    var phrases = a.phrases;
    var placed = [];
    var answer = h("div", { class: "aof-answer", "aria-live": "polite", "aria-label": "Your article so far" });
    var bank = h("div", { class: "aof-bank" });
    var feedback = h("p", { class: "b6-feedback", "aria-live": "polite" });
    var area = h("div", { class: "aof-game-area" });
    var order = shuffledDifferent(phrases.map(function (_, i) { return i; }));
    function draw() {
      answer.replaceChildren();
      if (!placed.length) answer.append(h("span", { class: "aof-placeholder", text: "Tap the first phrase below." }));
      placed.forEach(function (i) { answer.append(h("span", { class: "aof-placed", text: phrases[i] })); });
      bank.replaceChildren();
      order.forEach(function (i) {
        if (placed.indexOf(i) >= 0) return;
        bank.append(h("button", { type: "button", class: "aof-chip phrase", "data-idx": String(i), text: phrases[i], onclick: function (ev) {
          var want = placed.length;
          // duplicate phrase text counts as correct
          if (i === want || phrases[i] === phrases[want]) {
            placed.push(i);
            feedback.textContent = "";
            draw();
            if (placed.length === phrases.length) finish();
          } else {
            ev.currentTarget.classList.remove("wrong");
            void ev.currentTarget.offsetWidth;
            ev.currentTarget.classList.add("wrong");
            feedback.textContent = "Not that one yet. Try another phrase.";
          }
        } }));
      });
    }
    function finish() {
      markGame(n, "order");
      area.replaceChildren(winCard(band, n, "You put Article " + n + " in order!", n + "-fill", "Next: Missing Words \u2192"));
    }
    var peek = h("details", { class: "aof-peek" }, [h("summary", { text: "Peek at the article" }), h("p", { text: a.text })]);
    if (band === "youth") peek = null;
    area.append(answer, bank, feedback);
    draw();
    frame(main, band, n + "-order", [gameHead(n, "\ud83e\udde9 Tap in Order", "Tap the phrases in the right order."), area, peek]);
  }

  // (b) Fill in missing words, 3 levels
  var FILL = {
    little: [0.15, 0.3, 0.45],
    primary: [0.25, 0.45, 0.65],
    youth: [0.35, 0.55, 0.8]
  };
  function renderFill(main, band, n, startLevel) {
    var a = article(n);
    if (!a) { go(band); return; }
    var level = startLevel || 1;
    var toks = tokenize(a.text);
    var wordIdx = toks.map(function (t, i) { return t.isWord ? i : -1; }).filter(function (i) { return i >= 0; });
    var hidden = [], filled = {}, active = -1;
    var text = h("p", { class: "aof-cloze" });
    var bank = h("div", { class: "aof-bank" });
    var feedback = h("p", { class: "b6-feedback", "aria-live": "polite" });
    var area = h("div", { class: "aof-game-area" });
    var levels = h("div", { class: "aof-levels", role: "group", "aria-label": "Level" });
    function setup() {
      var frac = (FILL[band] || FILL.primary)[level - 1];
      var count = Math.max(level === 1 ? 2 : 3, Math.round(wordIdx.length * frac));
      count = Math.min(count, wordIdx.length);
      // skip the very first word on level 1 so kids have a start
      var pool = wordIdx.slice(level === 1 ? 1 : 0);
      var ord = seededOrder(pool.length, hashSeed(n + ":" + level + ":" + band));
      hidden = ord.slice(0, count).map(function (k) { return pool[k]; }).sort(function (x, y) { return x - y; });
      filled = {};
      active = hidden[0];
      feedback.textContent = "";
      draw();
    }
    function drawLevels() {
      levels.replaceChildren();
      [1, 2, 3].forEach(function (L) {
        var s = load(), r = s.a[n] || {};
        levels.append(h("button", { type: "button", class: "aof-level" + (L === level ? " on" : ""), "aria-pressed": L === level ? "true" : "false", onclick: function () { level = L; area.classList.remove("won"); setup(); } }, [
          "Level " + L, (r.fill || 0) >= L ? h("span", { "aria-label": "done", text: " \u2713" }) : null
        ]));
      });
    }
    function draw() {
      drawLevels();
      text.replaceChildren();
      toks.forEach(function (t, i) {
        if (hidden.indexOf(i) < 0) { text.append(document.createTextNode(t.pre + t.word + t.post + " ")); return; }
        if (t.pre) text.append(document.createTextNode(t.pre));
        if (filled[i] != null) {
          text.append(h("span", { class: "aof-blank filled", text: filled[i] }));
        } else {
          text.append(h("button", { type: "button", class: "aof-blank" + (i === active ? " active" : ""), "data-pos": String(i), "aria-label": "Blank" + (i === active ? ", next blank" : ""), text: "\u00a0", onclick: function () { active = i; draw(); } }));
        }
        if (t.post) text.append(document.createTextNode(t.post));
        text.append(document.createTextNode(" "));
      });
      bank.replaceChildren();
      var remaining = hidden.filter(function (i) { return filled[i] == null; }).map(function (i) { return toks[i].word; });
      var chips = shuffle(remaining);
      // younger kids see the choices; all ages get the word bank (tap, no typing)
      chips.forEach(function (w, k) {
        bank.append(h("button", { type: "button", class: "aof-chip", "data-word": w, text: w, onclick: function (ev) {
          if (active < 0) return;
          if (norm(w) === norm(toks[active].word)) {
            filled[active] = toks[active].word;
            feedback.textContent = "";
            var next = hidden.filter(function (i) { return filled[i] == null; })[0];
            active = next == null ? -1 : next;
            draw();
            if (next == null) finish();
          } else {
            ev.currentTarget.classList.remove("wrong");
            void ev.currentTarget.offsetWidth;
            ev.currentTarget.classList.add("wrong");
            feedback.textContent = band === "little" ? "Try again! Look at the first letter: " + toks[active].word.charAt(0) : "Try again!";
          }
        } }));
      });
      if (band === "little" && active >= 0) feedback.dataset.hint = toks[active].word.charAt(0);
    }
    function finish() {
      markGame(n, "fill", level);
      var more = level < 3;
      area.replaceChildren(winCard(band, n, more ? "Level " + level + " done! Try level " + (level + 1) + " for more blanks." : "You finished all 3 levels of Missing Words!", more ? null : n + "-scramble", "Next: Word Scramble \u2192"));
      if (more) {
        var btn = h("button", { type: "button", class: "b6-btn gold", text: "Level " + (level + 1) + " \u2192", onclick: function () { level++; area.classList.remove("won"); area.replaceChildren(text, bank, feedback); setup(); } });
        area.querySelector(".aof-win").insertBefore(btn, area.querySelector(".aof-win .b6-btn"));
      }
    }
    area.append(text, bank, feedback);
    setup();
    frame(main, band, n + "-fill", [gameHead(n, "\u270f\ufe0f Missing Words", "Tap a word to fill the gold blank. " + (HINTS[band] || "")), levels, area]);
  }

  // (c) Word scramble
  function scrambleWords(a, band) {
    var toks = tokenize(a.text).filter(function (t) { return t.isWord; });
    var minLen = band === "little" ? 4 : 5;
    var seen = {}, pool = [];
    toks.forEach(function (t, i) {
      var key = norm(t.word);
      if (t.word.length >= minLen && !seen[key] && i > 0) { seen[key] = true; pool.push({ word: t.word, i: i }); }
    });
    if (pool.length < 3) toks.forEach(function (t, i) { if (t.word.length >= 3 && !seen[norm(t.word)]) { seen[norm(t.word)] = true; pool.push({ word: t.word, i: i }); } });
    var want = band === "little" ? 3 : band === "youth" ? 5 : 4;
    // spread picks across the article
    pool.sort(function (x, y) { return x.i - y.i; });
    var picks = [];
    for (var k = 0; k < Math.min(want, pool.length); k++) picks.push(pool[Math.floor(k * pool.length / Math.min(want, pool.length))]);
    return { picks: picks, toks: toks };
  }
  function renderScramble(main, band, n) {
    var a = article(n);
    if (!a) { go(band); return; }
    var info = scrambleWords(a, band);
    var picks = info.picks, toks = info.toks;
    var wi = 0, built = [];
    var context = h("p", { class: "aof-context" });
    var tiles = h("div", { class: "aof-bank letters" });
    var feedback = h("p", { class: "b6-feedback", "aria-live": "polite" });
    var progress = h("p", { class: "aof-hint", "aria-live": "polite" });
    var area = h("div", { class: "aof-game-area" });
    var letters = [];
    function setup() {
      var w = picks[wi].word;
      letters = shuffledDifferent(w.split("")).map(function (ch, k) { return { ch: ch, k: k, used: false }; });
      built = [];
      feedback.textContent = "";
      draw();
    }
    function draw() {
      var pick = picks[wi], w = pick.word;
      progress.textContent = "Word " + (wi + 1) + " of " + picks.length;
      // context sentence with this word blanked
      context.replaceChildren();
      // Long articles: show the words around the missing word so the letters stay in view.
      var lo = 0, hi = toks.length - 1;
      if (toks.length > 26) { lo = Math.max(0, pick.i - 9); hi = Math.min(toks.length - 1, pick.i + 11); }
      if (lo > 0) context.append(document.createTextNode("\u2026 "));
      toks.forEach(function (t, i) {
        if (i < lo || i > hi) return;
        if (i === pick.i) context.append(h("span", { class: "aof-blank active aof-spell", "aria-label": "Missing word, " + w.length + " letters", text: built.length ? built.map(function (b) { return b.ch; }).join("") + (built.length < w.length ? " " + "_ ".repeat(w.length - built.length).trim() : "") : "_ ".repeat(w.length).trim() }));
        else context.append(document.createTextNode(t.pre + t.word + t.post));
        context.append(document.createTextNode(" "));
      });
      if (hi < toks.length - 1) context.append(document.createTextNode("\u2026"));
      tiles.replaceChildren();
      letters.forEach(function (L) {
        tiles.append(h("button", { type: "button", class: "aof-tile" + (L.used ? " used" : ""), "data-letter": L.ch, disabled: L.used, text: L.ch, onclick: function () {
          if (L.used) return;
          L.used = true; built.push(L);
          draw();
          if (built.length === w.length) check();
        } }));
      });
    }
    function check() {
      var w = picks[wi].word;
      if (norm(built.map(function (b) { return b.ch; }).join("")) === norm(w)) {
        feedback.textContent = "Yes! " + w;
        wi++;
        if (wi >= picks.length) { setTimeout(finish, 450); return; }
        setTimeout(setup, 650);
      } else {
        feedback.textContent = "Almost! Try the letters in a different order.";
        var sp = context.querySelector(".aof-spell");
        if (sp) { sp.classList.remove("wrong"); void sp.offsetWidth; sp.classList.add("wrong"); }
        setTimeout(function () { letters.forEach(function (L) { L.used = false; }); built = []; draw(); }, 900);
      }
    }
    function finish() {
      markGame(n, "scramble");
      area.replaceChildren(winCard(band, n, "You unscrambled every word!", n + "-letters", "Next: First Letters \u2192"));
    }
    var tools = h("div", { class: "b6-row" }, [
      h("button", { type: "button", class: "b6-btn plain", text: "\u232b Take back", onclick: function () { var L = built.pop(); if (L) L.used = false; draw(); } }),
      h("button", { type: "button", class: "b6-btn plain", text: "\ud83d\udd00 Mix again", onclick: function () { var cur = letters.map(function (L) { return L.ch; }); var mixed = shuffledDifferent(cur); letters = mixed.map(function (ch, k) { return { ch: ch, k: k, used: false }; }); built = []; draw(); } })
    ]);
    area.append(progress, context, tiles, tools, feedback);
    setup();
    frame(main, band, n + "-scramble", [gameHead(n, "\ud83d\udd00 Word Scramble", "Tap the letters to spell the missing word."), area]);
  }

  // (d) First-letter challenge
  function renderLetters(main, band, n) {
    var a = article(n);
    if (!a) { go(band); return; }
    var toks = tokenize(a.text);
    var wordIdx = toks.map(function (t, i) { return t.isWord ? i : -1; }).filter(function (i) { return i >= 0; });
    // Younger kids get some whole words shown as anchors.
    var shown = {};
    wordIdx.forEach(function (i, k) {
      if (k === 0) { shown[i] = true; return; }
      if (band === "little" && k % 3 === 0) shown[i] = true;
      if (band === "primary" && k % 6 === 0) shown[i] = true;
    });
    var revealed = {}, mistakes = 0, hintNext = false;
    var text = h("p", { class: "aof-cloze letters" });
    var input = h("input", { class: "b6-input aof-type", type: "text", autocomplete: "off", autocapitalize: "none", autocorrect: "off", spellcheck: "false", "aria-label": "Type the next word", placeholder: "Type the next word" });
    var feedback = h("p", { class: "b6-feedback", "aria-live": "polite" });
    var area = h("div", { class: "aof-game-area" });
    function nextIdx() { return wordIdx.filter(function (i) { return !shown[i] && !revealed[i]; })[0]; }
    function cue(t) {
      var w = t.word;
      if (band === "little" && w.length > 2) return w.charAt(0) + " " + "_ ".repeat(w.length - 2).trim() + " " + w.charAt(w.length - 1);
      if (band === "primary" && w.length > 4) return w.charAt(0) + " " + "_ ".repeat(w.length - 1).trim();
      return w.charAt(0) + (w.length > 1 ? " " + "_ ".repeat(w.length - 1).trim() : "");
    }
    function draw() {
      var nx = nextIdx();
      text.replaceChildren();
      toks.forEach(function (t, i) {
        if (!t.isWord || shown[i] || revealed[i]) { text.append(document.createTextNode(t.pre + t.word + t.post + " ")); return; }
        if (t.pre) text.append(document.createTextNode(t.pre));
        text.append(h("span", { class: "aof-cue" + (i === nx ? " active" : ""), "data-pos": String(i), text: cue(t) }));
        if (t.post) text.append(document.createTextNode(t.post));
        text.append(document.createTextNode(" "));
      });
      var left = wordIdx.filter(function (i) { return !shown[i] && !revealed[i]; }).length;
      progress.textContent = left ? left + (left === 1 ? " word" : " words") + " to go" : "";
    }
    var progress = h("p", { class: "aof-hint", "aria-live": "polite" });
    function submit() {
      var nx = nextIdx();
      if (nx == null) return;
      var val = input.value.trim().replace(/[^\p{L}\u2019'\-]/gu, "");
      if (!val) return;
      if (norm(val) === norm(toks[nx].word)) {
        revealed[nx] = true; mistakes = 0; hintNext = false;
        feedback.textContent = "";
        input.value = "";
        draw();
        if (nextIdx() == null) finish();
      } else {
        mistakes++;
        input.classList.remove("wrong"); void input.offsetWidth; input.classList.add("wrong");
        var w = toks[nx].word;
        if (mistakes >= 2 || band === "little") feedback.textContent = "Try again! It starts with \u201c" + w.charAt(0) + "\u201d and has " + w.length + " letters.";
        else feedback.textContent = "Try again!";
        input.select();
      }
    }
    function finish() {
      markGame(n, "letters");
      var s = load();
      area.replaceChildren(winCard(band, n, "You remembered Article " + n + " from just the first letters!", passed(s, n) ? null : null, null));
      var win = area.querySelector(".aof-win");
      if (!passed(s, n)) {
        win.insertBefore(h("p", { class: "aof-pass-note", text: "Next: say Article " + n + " to a parent or teacher." }), win.querySelector(".b6-btn"));
      }
    }
    var form = h("form", { class: "aof-type-row", onsubmit: function (e) { e.preventDefault(); submit(); } }, [
      input,
      h("button", { type: "submit", class: "b6-btn gold aof-check", text: "Check" })
    ]);
    var help = h("div", { class: "b6-row" }, [
      h("button", { type: "button", class: "b6-btn plain", text: "\ud83d\udca1 Show this word", onclick: function () {
        var nx = nextIdx(); if (nx == null) return;
        revealed[nx] = true; input.value = ""; feedback.textContent = "";
        draw();
        if (nextIdx() == null) finish();
      } }),
      listenBtn(a.text, "Listen")
    ]);
    area.append(progress, text, form, help, feedback);
    draw();
    var hintText = band === "little" ? "Each blank shows the first and last letter. Some words are filled in to help." : band === "primary" ? "Each blank shows the first letter. A few words are filled in to help." : "Each blank shows only the first letter.";
    frame(main, band, n + "-letters", [gameHead(n, "\ud83c\udf1f First Letters", hintText), area]);
  }

  // Optional: which article number is this?
  function renderQuiz(main, band) {
    var rounds = shuffle(ARTICLES.map(function (a) { return a.n; })).slice(0, 5);
    var ri = 0, score = 0, locked = false;
    var box = h("div", { class: "aof-game-area" });
    function draw() {
      locked = false;
      var n = rounds[ri], a = article(n);
      var useMeaning = ri % 2 === 1;
      var opts = [n];
      shuffle(ARTICLES.map(function (x) { return x.n; })).forEach(function (x) { if (opts.length < 4 && opts.indexOf(x) < 0) opts.push(x); });
      opts = shuffle(opts);
      var feedback = h("p", { class: "b6-feedback", "aria-live": "polite" });
      var choices = h("div", { class: "aof-quiz-choices" });
      opts.forEach(function (o) {
        choices.append(h("button", { type: "button", class: "aof-choice-num", "data-n": String(o), text: String(o), "aria-label": "Article " + o, onclick: function (ev) {
          if (locked) return;
          if (o === n) {
            locked = true; score++;
            ev.currentTarget.classList.add("right");
            feedback.textContent = "Yes! That is Article " + n + ".";
            setTimeout(function () { ri++; if (ri >= rounds.length) finish(); else draw(); }, 900);
          } else {
            ev.currentTarget.classList.add("wrong"); ev.currentTarget.disabled = true;
            feedback.textContent = "Try another number.";
          }
        } }));
      });
      box.replaceChildren(
        h("p", { class: "aof-hint", text: "Question " + (ri + 1) + " of " + rounds.length }),
        h("section", { class: "aof-quiz-card" }, [
          h("p", { class: "b6-kicker", text: useMeaning ? "What it means" : "Which article says\u2026" }),
          h("p", { class: "aof-quiz-text", text: useMeaning ? (a.meaning[band] || a.meaning.primary) : "\u201c" + a.text + "\u201d" })
        ]),
        h("p", { class: "aof-quiz-q", text: "Which article number is this?" }),
        choices, feedback
      );
    }
    function finish() {
      var s = load(); s.quiz = (s.quiz || 0) + 1; save(s);
      box.replaceChildren(h("section", { class: "b6-win aof-win" }, [
        h("div", { class: "b6-win-stars", "aria-hidden": "true", text: "\u2b50\u2b50\u2b50" }),
        h("h2", { text: "You did it!" }),
        h("p", { class: "b6-take", text: "You matched " + score + " of " + rounds.length + " articles." }),
        h("button", { type: "button", class: "b6-btn gold", text: "Play again", onclick: function () { renderQuiz(main, band); } }),
        h("button", { type: "button", class: "b6-btn plain", text: "Articles of Faith", onclick: function () { go(band); } })
      ]));
    }
    draw();
    frame(main, band, "quiz", [h("h1", { class: "b6-h1 aof-title", text: "\u2753 Which Article Is This?" }), box]);
  }

  // Temple Ring Path
  function renderPath(main, band) {
    var s = load();
    var m = masteredCount(), p = passedCount();
    var head = h("section", { class: "aof-hero small" }, [
      h("h1", { class: "b6-h1 aof-title", text: "\ud83d\udee4\ufe0f Temple Ring Path" }),
      h("p", { class: "aof-hero-text", text: "Each stone is one Article of Faith. Earn a \u2b50 by finishing First Letters, then say it to a parent or teacher to pass it off." }),
      h("div", { class: "aof-hero-counts" }, [h("span", { text: "\u2b50 " + m + " of 13 mastered" }), h("span", { text: "\u2713 " + p + " of 13 passed off" })])
    ]);
    var path = h("ol", { class: "aof-path", "aria-label": "Temple Ring Path, 13 stones" });
    for (var n = 1; n <= 13; n++) {
      (function (n) {
        var st = mastered(s, n), ps = passed(s, n);
        path.append(h("li", { class: "aof-stone-wrap " + (n % 2 ? "left" : "right") }, [
          h("button", { type: "button", class: "aof-stone" + (ps ? " passed" : "") + (st ? " mastered" : ""), "data-stone": String(n), "aria-label": "Article " + n + (st ? ", mastered" : "") + (ps ? ", passed off" : ""), onclick: function () { go(band, String(n)); } }, [
            h("span", { class: "aof-stone-n", text: String(n) }),
            st ? h("span", { class: "aof-stone-star", "aria-hidden": "true", text: "\u2b50" }) : null,
            ps ? h("span", { class: "aof-stone-check", "aria-hidden": "true", text: "\u2713" }) : null
          ])
        ]));
      })(n);
    }
    path.append(h("li", { class: "aof-stone-wrap temple" }, [
      h("button", { type: "button", class: "aof-temple-btn", "aria-label": "Temple" + (p === 13 ? ", celebration" : ""), onclick: function () { if (p === 13) go(band, "ring"); } }, [templeSVG(p === 13)])
    ]));
    var note = p === 13
      ? h("button", { type: "button", class: "b6-btn gold big", text: "\ud83c\udfdb\ufe0f See my celebration", onclick: function () { go(band, "ring"); } })
      : h("p", { class: "b6-muted center", text: (13 - p) + (13 - p === 1 ? " article" : " articles") + " left to pass off before the temple." });
    var legend = h("p", { class: "aof-legend" }, [h("span", { text: "\u2b50 Mastered (First Letters done)" }), h("span", { text: "\u2713 Passed off" })]);
    frame(main, band, "path", [head, legend, path, note]);
  }

  function renderRing(main, band) {
    var p = passedCount(), m = masteredCount();
    if (p < 13) {
      frame(main, band, "ring", [h("section", { class: "aof-hero" }, [
        templeSVG(false),
        h("h1", { class: "b6-h1 aof-title", text: "Almost there!" }),
        h("p", { class: "aof-hero-text", text: p + " of 13 articles passed off. Keep going on the Temple Ring Path!" }),
        h("button", { type: "button", class: "b6-btn gold", text: "Temple Ring Path", onclick: function () { go(band, "path"); } })
      ])]);
      return;
    }
    var s = load(); s.celebrated = true; save(s);
    var stars = h("div", { class: "aof-celebrate-stars", "aria-hidden": "true" });
    for (var i = 0; i < 13; i++) stars.append(h("span", { style: "animation-delay:" + (i * 0.12) + "s", text: "\u2b50" }));
    frame(main, band, "ring", [h("section", { class: "aof-celebrate" }, [
      stars,
      h("div", { class: "aof-ring", "aria-hidden": "true" }, [templeSVG(true), h("span", { class: "aof-ring-badge", text: "\ud83d\udc8d" })]),
      h("h1", { class: "aof-celebrate-title", text: "You\u2019ve earned your temple ring!" }),
      h("p", { class: "aof-celebrate-sub", text: "Show a Primary leader." }),
      h("p", { class: "b6-muted center", text: "You learned all 13 Articles of Faith. " + m + " of 13 mastered with First Letters." }),
      h("button", { type: "button", class: "b6-btn gold", text: "Temple Ring Path", onclick: function () { go(band, "path"); } }),
      h("button", { type: "button", class: "b6-btn plain", text: "Articles of Faith", onclick: function () { go(band); } })
    ])]);
  }

  function render(main, band, extra) {
    extra = extra || "";
    if (!extra) return renderHome(main, band);
    if (extra === "path") return renderPath(main, band);
    if (extra === "quiz") return renderQuiz(main, band);
    if (extra === "ring") return renderRing(main, band);
    var m = extra.match(/^(\d{1,2})(?:-(learn|order|fill|scramble|letters))?$/);
    if (!m) return renderHome(main, band);
    var n = Number(m[1]);
    if (n < 1 || n > 13) return renderHome(main, band);
    if (!m[2]) return renderArticle(main, band, n);
    if (m[2] === "learn") return renderLearn(main, band, n);
    if (m[2] === "order") return renderOrder(main, band, n);
    if (m[2] === "fill") return renderFill(main, band, n);
    if (m[2] === "scramble") return renderScramble(main, band, n);
    if (m[2] === "letters") return renderLetters(main, band, n);
  }

  window.B6AOF = { render: render, summary: summary, masteredCount: masteredCount, passedCount: passedCount };
})();
