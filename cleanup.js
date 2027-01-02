/* Bay 6 Disciples cleanup layer (Dec 30, 2026).
   Adds a simple picture-first home, a Play list, My Rewards, and a friendly Disciples Board
   on top of the existing app. Existing games, saved progress (localStorage) and the
   leaderboard API are unchanged. */
(function () {
  "use strict";
  var PREFIX = "bay6disciples";
  var API_FALLBACK = "";
  var BANDS = [
    { id: "little", label: "Little Ones", ages: "4\u20137", icon: "\ud83e\uddf8" },
    { id: "primary", label: "Primary", ages: "8\u201311", icon: "\ud83d\udcd6" },
    { id: "youth", label: "Youth", ages: "12\u201317", icon: "\u26f0\ufe0f" }
  ];
  var AVATARS = [
    ["shield", "Shield", "\ud83d\udee1\ufe0f"],
    ["star", "Star", "\u2b50"],
    ["temple", "Temple", "\ud83c\udfdb\ufe0f"],
    ["ship", "Ship", "\u26f5"],
    ["dove", "Dove", "\ud83d\udd4a\ufe0f"],
    ["lion", "Lion", "\ud83e\udd81"]
  ];
  var PAGES = {
    little: ["nativity-star", "helping-hands", "ctr-shield", "bethlehem-star"],
    primary: ["good-shepherd", "temple", "jesus-children", "scriptures", "family-prayer", "noahs-ark"],
    youth: ["empty-garden", "liahona", "stained-glass-lamb", "tree-of-life", "calming-storm", "temple-stained-glass"]
  };
  var PAGE_TITLES = {
    "nativity-star": "Nativity Star", "helping-hands": "Helping Hands", "ctr-shield": "CTR Shield",
    "bethlehem-star": "Bethlehem Star", "good-shepherd": "The Good Shepherd", temple: "Temple",
    "jesus-children": "Jesus and the Children", scriptures: "Scriptures", "family-prayer": "Family Prayer",
    "noahs-ark": "Noah\u2019s Ark", "empty-garden": "Garden Tomb", liahona: "Liahona",
    "stained-glass-lamb": "Lamb and Shepherd", "tree-of-life": "Tree of Life",
    "calming-storm": "Jesus Calms the Storm", "temple-stained-glass": "Temple Stained Glass"
  };
  var QUESTS = [["nephi", "Nephi\u2019s Voyage"], ["peter", "Walking on Water"], ["david", "David and Goliath"], ["daniel", "Daniel in the Lions\u2019 Den"], ["moroni", "Captain Moroni\u2019s Stand"]];
  var ACTS = {
    match: ["Picture Matching", "\ud83c\udccf"], stories: ["Mini-Stories", "\ud83d\udcd6"], trace: ["Trace & Story Order", "\u270f\ufe0f"],
    bingo: ["Listen-and-Tap Bingo", "\ud83c\udfb5"], stickers: ["Sticker Scenes", "\ud83c\udf1f"], vault: ["Puzzle Vault", "\ud83e\udde9"],
    family: ["Family Trivia", "\ud83d\udc68\u200d\ud83d\udc69\u200d\ud83d\udc67"], disciples: ["This Week\u2019s Puzzles", "\ud83d\uddde\ufe0f"], crossword: ["Crossword", "\u2712\ufe0f"],
    trivia: ["Scripture Trivia", "\u2753"], map: ["Missionary Map", "\ud83d\uddfa\ufe0f"], flash: ["Gospel Flash Cards", "\ud83c\udccf"],
    word: ["Gospel Word", "\ud83d\udd24"], who: ["Who Am I?", "\ud83d\udd75\ufe0f"], articles: ["Articles of Faith", "\ud83d\udcdc"],
    timeline: ["Scripture Timeline", "\u23f3"], verse: ["Verse Match", "\ud83d\udcd6"], connect: ["Gospel Connections", "\ud83d\udd17"],
    ship: ["Build Nephi\u2019s Ship", "\u26f5"], cipher: ["Secret Codes", "\ud83d\udd10"], cases: ["Scripture Case Files", "\ud83d\udcc1"],
    challenge: ["Scripture Challenge", "\ud83c\udfc5"], testimony: ["Testimony Helper", "\ud83d\udcac"]
  };
  var BAND_ACTS = {
    little: ["match", "stories", "trace", "stickers", "bingo", "vault", "family", "testimony"],
    primary: ["disciples", "trivia", "crossword", "flash", "who", "word", "verse", "timeline", "connect", "ship", "cipher", "articles", "match", "bingo", "family", "testimony"],
    youth: ["challenge", "cases", "crossword", "flash", "who", "word", "verse", "timeline", "connect", "ship", "cipher", "articles", "family", "testimony"]
  };
  var BADGES = [
    [1, "First Step", "\ud83d\udc63", "You started learning of Jesus."],
    [5, "Lost Sheep Finder", "\ud83d\udc11", "Jesus, the Good Shepherd, finds every one."],
    [10, "Good Samaritan", "\ud83e\udd1d", "You keep helping and learning, like the Good Samaritan."],
    [25, "Light Bearer", "\ud83d\udd6f\ufe0f", "Jesus said, I am the light of the world."],
    [50, "Disciple of Christ", "\ud83c\udfc6", "You finished 50 ways to learn of Jesus Christ!"]
  ];
  var STORIES = window.B6D_STORIES || [];

  // ---------- storage ----------
  function get(k, d) { try { var v = localStorage.getItem(PREFIX + ":" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(PREFIX + ":" + k, JSON.stringify(v)); } catch (e) {} }
  function profiles() { var p = get("ward-profiles", { profiles: [], activeId: "" }); if (!p || !Array.isArray(p.profiles)) p = { profiles: [], activeId: "" }; return p; }
  function active() { var p = profiles(); return p.profiles.filter(function (x) { return x.id === p.activeId; })[0] || null; }
  function kidKey() { var a = active(); return a ? a.id : "guest"; }
  function journey() {
    var a = active();
    var j = a ? get("journey:" + a.id, null) : null;
    if (!j) j = get("journey", null);
    return j || {};
  }
  function passport() {
    var a = active();
    var p = a ? get("passport:" + a.id, null) : null;
    if (!p) p = get("passport", null);
    return p || { stamps: {}, days: [] };
  }
  function mine() { return get("kid:" + kidKey(), { stories: {}, visits: [] }); }
  function saveMine(m) { set("kid:" + kidKey(), m); }

  function route() {
    var parts = location.hash.replace(/^#\/?/, "").split("/");
    var band = BANDS.some(function (b) { return b.id === parts[0]; }) ? parts[0] : (get("band", "little") || "little");
    if (!BANDS.some(function (b) { return b.id === band; })) band = "little";
    return { band: band, act: parts[1] || "", extra: parts[2] || "" };
  }
  function go(band, act, extra) { location.hash = "#/" + band + (act ? "/" + act : "") + (extra ? "/" + extra : ""); }

  // ---------- catalog & progress ----------
  function catalog(band) {
    var items = [];
    for (var s = 1; s <= 20; s++) items.push({ key: "sheep:" + s, title: "Lost Sheep " + s, icon: "\ud83d\udc11", route: "sheep", group: "Adventure games", kind: "sheep", n: s });
    for (var i = 1; i <= 15; i++) items.push({ key: "iron:" + i, title: "Iron Rod " + i, icon: "\ud83e\ude84", route: "iron", group: "Adventure games", kind: "iron", n: i });
    QUESTS.forEach(function (q) { items.push({ key: "quest:" + q[0], title: q[1], icon: "\ud83d\uddfa\ufe0f", route: "quests/" + q[0], group: "Adventure games", kind: "quest", id: q[0] }); });
    [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]].forEach(function (a) { items.push({ key: "armor:" + a[0], title: "Armor of God \u00b7 " + a[1], icon: "\ud83d\udee1\ufe0f", route: "armor", group: "Adventure games", kind: "armor", id: a[0] }); });
    STORIES.forEach(function (st) { items.push({ key: "story:" + st.id, title: st.title, icon: st.icon, route: "story/" + st.id, group: "Stories of Jesus", kind: "story", id: st.id }); });
    PAGES[band].forEach(function (p) { items.push({ key: "page:" + p, title: "Color: " + PAGE_TITLES[p], icon: "\ud83c\udfa8", route: "color", group: "Coloring", kind: "page", id: p }); });
    BAND_ACTS[band].forEach(function (a) { items.push({ key: "act:" + a, title: ACTS[a][0], icon: ACTS[a][1], route: a, group: "Puzzles & quiet games", kind: "act", id: a }); });
    items.push({ key: "aof:ring", title: "Articles of Faith \u00b7 Temple Ring", icon: "\ud83d\udcdc", route: "aof", group: "Articles of Faith", kind: "aof" });
    return items;
  }
  function isDone(it, j, pp, m) {
    var earned = j.earned || {};
    if (it.kind === "sheep") return (j.sheep || 0) >= it.n || !!earned[it.key];
    if (it.kind === "iron") return (j.iron || 0) >= it.n || !!earned[it.key];
    if (it.kind === "quest") return !!(j.quests && j.quests[it.id]) || !!earned[it.key];
    if (it.kind === "armor") return !!(j.armor && j.armor[it.id]);
    if (it.kind === "story") return !!(m.stories && m.stories[it.id]);
    if (it.kind === "aof") return !!(window.B6AOF && B6AOF.passedCount() >= 13);
    if (it.kind === "page") return !!(j.pages && j.pages[it.id]) || !!earned["color:" + it.id];
    if (it.kind === "act") {
      if (pp.stamps && pp.stamps[it.id]) return true;
      if (it.id === "testimony" && pp.stamps && (pp.stamps["testimony-practice"] || pp.stamps.testimony)) return true;
      if (it.id === "connect" && pp.stamps && pp.stamps.connections) return true;
      if (it.id === "trace" && pp.stamps && pp.stamps.sequence) return true;
      if (it.id === "vault" && ((pp.stamps && pp.stamps.disciples) || earned["act:disciples"])) return true;
      return !!earned["act:" + it.id];
    }
    return false;
  }
  function progress(band) {
    var j = journey(), pp = passport(), m = mine();
    var items = catalog(band);
    items.forEach(function (it) { it.done = isDone(it, j, pp, m); });
    if (j.armor && j.armor.pass) {
      var remainingArmor = items.filter(function (it) { return it.kind === "armor" && !it.done; });
      if (remainingArmor.length) {
        var credited = remainingArmor[remainingArmor.length - 1];
        credited.done = true;
        credited.title = "Armor of God \u00b7 2 Players";
      }
    }
    var done = items.filter(function (it) { return it.done; }).length;
    return { items: items, done: done, total: items.length, journey: j, passport: pp, mine: m };
  }
  var CARD_NEEDS = [{sheep:1},{sheep:5},{iron:1},{iron:5},{quest:"nephi"},{quest:"peter"},{quest:"david"},{quest:"daniel"},{quest:"moroni"},{armor:"easy"},{armor:"medium"},{armor:"hard"},{color:true},{page:"nativity-star"},{page:"empty-garden"},{page:"scriptures"},{iron:10},{sheep:10},{sheep:20},{iron:15},{quests:3},{stones:12},{stones:24},{armor:"pass"}];
  function cardCount(j) {
    return CARD_NEEDS.filter(function (n) {
      if (n.sheep) return (j.sheep || 0) >= n.sheep;
      if (n.iron) return (j.iron || 0) >= n.iron;
      if (n.quest) return !!(j.quests && j.quests[n.quest]);
      if (n.quests) return Object.keys(j.quests || {}).length >= n.quests;
      if (n.armor) return !!(j.armor && j.armor[n.armor]);
      if (n.color) return !!j.color;
      if (n.page) return !!(j.pages && j.pages[n.page]);
      if (n.stones) return stones(j) >= n.stones;
      return false;
    }).length;
  }
  function stones(j) { return Math.min(24, Object.keys(j.earned || {}).length); }

  function today() { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Denver", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
  function sundayOf(day) { var d = new Date(day + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); }
  function recordVisit() {
    var m = mine(); var t = today();
    m.visits = m.visits || [];
    if (m.visits.indexOf(t) < 0) { m.visits.push(t); saveMine(m); }
  }
  function sundayStreak(pp, m) {
    var days = (pp.days || []).concat(m.visits || []);
    var weeks = {};
    days.forEach(function (d) { if (/^\d{4}-\d{2}-\d{2}$/.test(d)) weeks[sundayOf(d)] = true; });
    var cur = sundayOf(today());
    var count = 0;
    var w = cur;
    if (!weeks[w]) { var p = new Date(w + "T12:00:00Z"); p.setUTCDate(p.getUTCDate() - 7); w = p.toISOString().slice(0, 10); }
    while (weeks[w]) { count++; var q = new Date(w + "T12:00:00Z"); q.setUTCDate(q.getUTCDate() - 7); w = q.toISOString().slice(0, 10); }
    return { streak: count, total: Object.keys(weeks).length };
  }
  function isFastSunday() {
    var t = today(); var d = new Date(t + "T12:00:00Z");
    return d.getUTCDay() === 0 && d.getUTCDate() <= 7;
  }

  // ---------- DOM helpers ----------
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }
  function put(parent, kids) { kids.forEach(function (c) { if (c != null && c !== false) parent.append(c); }); }
  function avatarEmoji(a) { var f = AVATARS.filter(function (x) { return x[0] === a; })[0]; return f ? f[2] : "\u2b50"; }

  // ---------- visible age-group switcher ----------
  function validBand(b) { return BANDS.some(function (x) { return x.id === b; }); }
  function bandInfo(b) { return BANDS.filter(function (x) { return x.id === b; })[0] || BANDS[0]; }
  function profilePlayBand(p) {
    if (!p) return null;
    var saved = get("play-age:" + p.id, null);
    if (saved && saved.profileBand === p.band && validBand(saved.band)) return saved.band;
    return p.band;
  }
  function chooseAge(b, act) {
    if (!validBand(b)) return;
    var a = active();
    var current = route();
    if (a) set("play-age:" + a.id, { band: b, profileBand: a.band });
    set("band", b);
    boardState.band = b;
    var target = "#/" + b + (act ? "/" + act : "");
    if (act === "aof" && current.act === "aof" && current.extra) target += "/" + current.extra;
    if (activeLayer && (activeLayer.kind === "ages" || activeLayer.kind === "inline")) {
      var layer = activeLayer;
      if (location.hash === target) {
        navigateBack();
        return;
      }
      activeLayer = null;
      layer.close(false);
      replaceRoute(target);
      return;
    }
    if (current.band === b && current.act === (act || "")) {
      force = true;
      rerender();
    } else {
      go(b, act || "");
    }
  }
  var focusAge = null;
  function ageControl(band, act) {
    var a = active();
    var segments = h("div", { class: "b6-age-segments", role: "group", "aria-label": a ? "Change age group for " + a.name.split(" ")[0] : "Change age group" });
    BANDS.forEach(function (b) {
      var on = b.id === band;
      segments.append(h("button", {
        type: "button",
        class: "b6-age-option" + (on ? " on" : ""),
        "data-age": b.id,
        "aria-pressed": on ? "true" : "false",
        "aria-label": "Ages " + b.ages + ", " + b.label + (on ? ", current age group" : ""),
        onclick: function () {
          focusAge = b.id;
          chooseAge(b.id, act);
          // If navigation did not rerender, clear the focus request later.
          setTimeout(restoreAgeFocus, 150);
        }
      }, [
        h("span", { class: "b6-age-picture", "aria-hidden": "true", text: b.icon }),
        h("b", { text: "Ages " + b.ages }),
        h("span", { class: "b6-age-group", text: b.label }),
        on ? h("span", { class: "b6-age-check", "aria-hidden": "true", text: "\u2713" }) : null
      ]));
    });
    return h("section", { class: "b6-age-switch" }, [
      h("div", { class: "b6-age-heading" }, [
        h("b", { text: "Change age group" }),
        h("span", { text: a ? "For " + a.name.split(" ")[0] : "Tap an age" })
      ]),
      segments
    ]);
  }
  function restoreAgeFocus() {
    if (!focusAge) return;
    var el = document.querySelector('.b6-age-option[data-age="' + focusAge + '"]');
    focusAge = null;
    if (el) el.focus({ preventScroll: true });
  }
  function currentAgeBar(band, act) {
    var b = bandInfo(band);
    var wrap = h("div", { class: "b6-current-age-wrap" });
    var panel = h("div", { class: "b6-age-expanded", hidden: true });
    function collapse() {
      panel.hidden = true;
      panel.replaceChildren();
      change.setAttribute("aria-expanded", "false");
    }
    var change = h("button", {
      type: "button", class: "b6-age-change", "aria-expanded": "false",
      "aria-label": "Change age group", text: "Change",
      onclick: function () {
        if (!panel.hidden) {
          if (activeLayer && activeLayer.element === wrap) navigateBack();
          else collapse();
          return;
        }
        panel.hidden = false;
        change.setAttribute("aria-expanded", "true");
        panel.replaceChildren(ageControl(band, act));
        syncNavForClick();
        pushLayer("inline", collapse, wrap);
      }
    });
    wrap.append(h("div", { class: "b6-current-age" }, [
      h("span", { class: "b6-current-age-text" }, [
        h("span", { "aria-hidden": "true", text: b.icon + " " }),
        h("b", { text: "Ages " + b.ages }),
        h("span", { text: " \u00b7 " + b.label })
      ]),
      change
    ]), panel);
    return wrap;
  }

  // ---------- screens ----------
  function tile(icon, title, sub, onclick, cls) {
    return h("button", { type: "button", class: "b6-tile " + (cls || ""), onclick: onclick }, [
      h("span", { class: "b6-tile-icon", "aria-hidden": "true", text: icon }),
      h("span", { class: "b6-tile-title", text: title }),
      sub ? h("span", { class: "b6-tile-sub", text: sub }) : null
    ]);
  }
  function nextItem(p) {
    var order = ["sheep", "story", "quest", "iron", "page", "act", "armor"];
    for (var i = 0; i < order.length; i++) {
      var f = p.items.filter(function (it) { return !it.done && it.kind === order[i]; })[0];
      if (f) return f;
    }
    return p.items[0];
  }
  function progressBar(p) {
    var pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
    return h("button", { type: "button", class: "b6-progress", onclick: function () { go(route().band, "rewards"); }, "aria-label": p.done + " of " + p.total + " done. Open My Rewards" }, [
      h("span", { class: "b6-progress-text", text: "\u2b50 " + p.done + " of " + p.total + " done" }),
      h("span", { class: "b6-bar" }, [h("span", { class: "b6-bar-fill", style: "width:" + pct + "%" })])
    ]);
  }

  function renderHome(main, band) {
    var p = progress(band);
    var a = active();
    var nx = nextItem(p);
    main.replaceChildren();
    main.classList.add("b6-main");
    put(main, [
      h("div", { class: "b6-hello" }, [
        h("h1", { text: a ? "Hi, " + a.name.split(" ")[0] + "!" : "Hi, friend!" }),
        h("p", { text: "Let\u2019s learn about Jesus Christ." })
      ]),
      ageControl(band, ""),
      h("button", { type: "button", class: "b6-start", onclick: function () { openItem(band, nx); } }, [
        h("span", { class: "b6-start-icon", "aria-hidden": "true", text: "\u25b6\ufe0f" }),
        h("span", { class: "b6-start-text" }, [
          h("b", { text: p.done ? "Keep playing" : "Start here" }),
          h("span", { text: nx.icon + " " + nx.title })
        ])
      ]),
      isFastSunday() ? h("button", { type: "button", class: "b6-fast", onclick: function () { go(band, "testimony"); } }, [
        h("span", { "aria-hidden": "true", text: "\ud83d\udcac" }), h("span", { text: "Fast Sunday: practice your testimony of Jesus" })
      ]) : null,
      h("div", { class: "b6-grid" }, [
        tile("\ud83c\udfae", "Play", "Games & stories", function () { go(band, "all"); }),
        tile("\ud83c\udfa8", "Color", "Color a picture", function () { go(band, "color"); }),
        tile("\ud83c\udfc6", "My Rewards", stones(p.journey) + (stones(p.journey) === 1 ? " temple stone" : " temple stones"), function () { go(band, "rewards"); }),
        tile("\ud83c\udfc5", "Disciples Board", "See your friends", function () { go(band, "board"); })
      ]),
      aofHomeTile(band),
      progressBar(p)
    ]);
  }
  function aofSummary() {
    try { return window.B6AOF && B6AOF.summary ? B6AOF.summary() : { mastered: 0, passed: 0 }; } catch (e) { return { mastered: 0, passed: 0 }; }
  }
  function aofHomeTile(band) {
    var s = aofSummary();
    var sub = s.passed ? "\u2713 " + s.passed + " of 13 passed off \u00b7 \u2b50 " + s.mastered + " mastered" : "Learn all 13 \u00b7 earn your temple ring";
    return h("button", { type: "button", class: "b6-tile aof-home-tile", onclick: function () { go(band, "aof"); } }, [
      h("span", { class: "b6-tile-icon", "aria-hidden": "true", text: "\ud83d\udcdc" }),
      h("span", { class: "aof-home-text" }, [
        h("span", { class: "b6-tile-title", text: "Articles of Faith" }),
        h("span", { class: "aof-home-challenge", text: "\u2b50 Temple Ring Challenge" }),
        h("span", { class: "b6-tile-sub", text: sub })
      ]),
      h("span", { class: "aof-home-go", "aria-hidden": "true", text: "\u203a" })
    ]);
  }

  function openItem(band, it) {
    if (it.kind === "sheep") set("sheep-level:" + band, Math.min(20, it.n));
    if (it.kind === "iron") set("iron-level:" + band, Math.min(15, it.n));
    var r = it.route.split("/");
    go(band, r[0], r[1]);
  }

  // ---------- consistent back navigation ----------
  var navIndex = 0;
  var layerSeq = 0;
  var activeLayer = null;
  var backPending = false;
  var backTimer = null;

  function currentNav() {
    return history.state && typeof history.state === "object" ? history.state.b6Nav : null;
  }
  function navData(idx, layer) {
    var st = history.state && typeof history.state === "object" && !Array.isArray(history.state) ? Object.assign({}, history.state) : {};
    st.b6Nav = { idx: idx, layer: layer || null };
    return st;
  }
  function parentRoute(r) {
    var base = "#/" + r.band;
    if (!r.act || r.act === "all" || r.act === "rewards" || r.act === "board" || r.act === "color") return r.act ? base : "";
    if (r.act === "join" || r.act === "profile") return base + "/board";
    if (r.act === "cards" || r.act === "passport") return base + "/rewards";
    if (r.act === "stickers") return base + "/color";
    if (r.act === "quests" && r.extra) return base + "/quests";
    if (r.act === "aof") {
      if (!r.extra) return base;
      var am = r.extra.match(/^(\d{1,2})-(learn|order|fill|scramble|letters)$/);
      return am ? base + "/aof/" + am[1] : base + "/aof";
    }
    return base + "/all";
  }
  function replaceRoute(target) {
    var old = location.href;
    history.replaceState(navData(navIndex, null), "", target);
    window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL: old, newURL: location.href }));
  }
  function navigateBack() {
    syncNavForClick();
    if (backPending) return;
    if (navIndex > 0) {
      backPending = true;
      clearTimeout(backTimer);
      backTimer = setTimeout(function () { backPending = false; }, 1000);
      history.back();
      return;
    }
    if (activeLayer) {
      var l = activeLayer;
      activeLayer = null;
      l.close(false);
      return;
    }
    var parent = parentRoute(route());
    if (parent) replaceRoute(parent);
  }
  function pushLayer(kind, close, element) {
    navIndex++;
    var id = Date.now().toString(36) + "-" + (++layerSeq);
    activeLayer = { id: id, kind: kind, close: close, element: element || null, hash: location.hash };
    history.pushState(navData(navIndex, id), "", location.href);
  }
  function syncNavForClick() {
    // A click can happen before the hashchange task for a newly opened screen.
    if (!currentNav()) {
      navIndex++;
      history.replaceState(navData(navIndex, null), "");
    }
  }
  function syncHistory() {
    var previous = navIndex;
    var st = currentNav();
    if (!st) {
      navIndex++;
      history.replaceState(navData(navIndex, null), "");
      st = currentNav();
    } else {
      navIndex = st.idx;
    }
    if (activeLayer && activeLayer.id !== st.layer) {
      var l = activeLayer;
      activeLayer = null;
      l.close(location.hash !== l.hash);
    }
  }
  function initHistory() {
    var st = currentNav();
    if (st && typeof st.idx === "number") {
      navIndex = st.idx;
      // Overlays are not restored after a reload; return to the screen underneath.
      if (st.layer && navIndex > 0) {
        history.back();
      }
    } else {
      navIndex = 0;
      var r = route();
      var parent = parentRoute(r);
      if (parent) {
        var target = location.href;
        history.replaceState(navData(0, null), "", parent);
        navIndex = 1;
        history.pushState(navData(1, null), "", target);
      } else {
        history.replaceState(navData(0, null), "");
      }
    }
    window.addEventListener("popstate", function () {
      var previous = navIndex;
      backPending = false;
      clearTimeout(backTimer);
      syncHistory();
      var st = currentNav();
      if (st && st.layer && !activeLayer && navIndex < previous && navIndex > 0) {
        // Skip an overlay entry whose overlay no longer exists.
        history.back();
      }
      setTimeout(rerender, 0);
    }, true);
    window.addEventListener("hashchange", function () { syncHistory(); }, true);
  }

  function backBtn(band, to, label) {
    return h("button", { type: "button", class: "b6-back", "aria-label": "Back", onclick: navigateBack }, [h("span", { "aria-hidden": "true", text: "\u2190" }), " Back"]);
  }

  function renderPlay(main, band) {
    var p = progress(band);
    main.replaceChildren();
    main.classList.add("b6-main");
    main.append(backBtn(band), h("h1", { class: "b6-h1", text: "Pick something to play" }), currentAgeBar(band, "all"), progressBar(p));
    function card(icon, title, sub, done, total, onclick) {
      return h("button", { type: "button", class: "b6-play" + (total && done >= total ? " done" : ""), onclick: onclick }, [
        h("span", { class: "b6-play-icon", "aria-hidden": "true", text: icon }),
        h("span", { class: "b6-play-title", text: title }),
        sub ? h("span", { class: "b6-play-sub", text: sub }) : null,
        total && done >= total ? h("span", { class: "b6-check", "aria-label": "Done", text: "\u2713" }) : null
      ]);
    }
    function count(kind) { var l = p.items.filter(function (it) { return it.kind === kind; }); return [l.filter(function (it) { return it.done; }).length, l.length]; }
    var adv = h("div", { class: "b6-play-grid" });
    var c;
    c = count("sheep"); adv.append(card("\ud83d\udc11", "Lost Sheep", c[0] + " of " + c[1] + " levels", c[0], c[1], function () { go(band, "sheep"); }));
    c = count("iron"); adv.append(card("\ud83e\ude84", "Iron Rod", c[0] + " of " + c[1] + " levels", c[0], c[1], function () { go(band, "iron"); }));
    c = count("quest"); adv.append(card("\ud83d\uddfa\ufe0f", "Scripture Quests", c[0] + " of " + c[1] + " quests", c[0], c[1], function () { go(band, "quests"); }));
    c = count("armor"); adv.append(card("\ud83d\udee1\ufe0f", "Armor of God", c[0] + " of " + c[1] + " won", c[0], c[1], function () { go(band, "armor"); }));
    main.append(h("h2", { class: "b6-h2", text: "Adventure games" }), adv);

    var stories = p.items.filter(function (it) { return it.kind === "story"; });
    var sd = stories.filter(function (it) { return it.done; }).length;
    main.append(h("h2", { class: "b6-h2", text: "Stories of Jesus  \u00b7  " + sd + "/" + stories.length }));
    var sg = h("div", { class: "b6-play-grid" });
    stories.forEach(function (it) {
      sg.append(card(it.icon, it.title, null, it.done ? 1 : 0, 1, function () { openItem(band, it); }));
    });
    main.append(sg);

    var pages = p.items.filter(function (it) { return it.kind === "page"; });
    var pd = pages.filter(function (it) { return it.done; }).length;
    main.append(h("h2", { class: "b6-h2", text: "Coloring" }));
    var cg = h("div", { class: "b6-play-grid" });
    cg.append(card("\ud83c\udfa8", "Color a Picture", pd + " of " + pages.length + " pages", pd, pages.length, function () { go(band, "color"); }));
    if (BAND_ACTS[band].indexOf("stickers") < 0) cg.append(card("\ud83c\udf1f", "Sticker Scenes", null, 0, 0, function () { go(band, "stickers"); }));
    main.append(cg);

    var acts = p.items.filter(function (it) { return it.kind === "act"; });
    var ad = acts.filter(function (it) { return it.done; }).length;
    var aofS = aofSummary();
    main.append(h("h2", { class: "b6-h2", text: "Articles of Faith" }), h("div", { class: "b6-play-grid" }, [
      card("\ud83d\udcdc", "Articles of Faith \u00b7 Temple Ring Challenge", aofS.passed + " of 13 passed off", aofS.passed, 13, function () { go(band, "aof"); })
    ]));
    main.append(h("h2", { class: "b6-h2", text: "Puzzles & quiet games  \u00b7  " + ad + "/" + acts.length }));
    var ag = h("div", { class: "b6-play-grid" });
    acts.forEach(function (it) {
      ag.append(card(it.icon, it.title, null, it.done ? 1 : 0, 1, function () { openItem(band, it); }));
    });
    main.append(ag);
  }

  function renderStory(main, band, id) {
    var idx = STORIES.map(function (s) { return s.id; }).indexOf(id);
    var st = STORIES[idx];
    main.replaceChildren();
    main.classList.add("b6-main");
    if (!st) { main.append(backBtn(band, "all", "Play"), h("p", { text: "Pick a story from the Play screen." })); return; }
    var text = st.text[band] || st.text.primary;
    var choices = band === "little" ? st.a.slice(0, 3) : st.a;
    var card = h("section", { class: "b6-story" }, [
      h("div", { class: "b6-story-icon", "aria-hidden": "true", text: st.icon }),
      h("h1", { class: "b6-h1", text: st.title }),
      h("p", { class: "b6-story-text", text: text }),
      window.B6Voice ? window.B6Voice.controls(["story-" + st.id + "-" + band], st.title + ". " + text) : null,
      h("p", { class: "b6-ref", text: st.ref })
    ]);
    var qbox = h("div", { class: "b6-quiz" }, [h("h2", { class: "b6-h2", text: st.q })]);
    var feedback = h("p", { class: "b6-feedback", "aria-live": "polite" });
    choices.forEach(function (c, i) {
      qbox.append(h("button", { type: "button", class: "b6-choice", text: c, onclick: function (ev) {
        if (i === st.ok) {
          ev.currentTarget.classList.add("right");
          finishStory(band, st, card, qbox);
        } else {
          ev.currentTarget.classList.add("wrong");
          ev.currentTarget.disabled = true;
          feedback.textContent = "Try again! Look at the story.";
        }
      } }));
    });
    qbox.append(feedback);
    main.append(backBtn(band, "all", "Play"), card, qbox);
  }

  function finishStory(band, st, card, qbox) {
    var m = mine();
    m.stories = m.stories || {};
    var first = !m.stories[st.id];
    m.stories[st.id] = true;
    saveMine(m);
    if (first) award("stories");
    var p = progress(band);
    var nextIdx = -1;
    for (var k = 1; k <= STORIES.length; k++) { var s = STORIES[(STORIES.indexOf(st) + k) % STORIES.length]; if (!m.stories[s.id]) { nextIdx = STORIES.indexOf(s); break; } }
    qbox.replaceChildren(h("section", { class: "b6-win" }, [
      h("div", { class: "b6-win-stars", "aria-hidden": "true", text: "\u2b50\u2b50\u2b50" }),
      h("h2", { text: "You did it!" }),
      h("p", { class: "b6-kicker", text: "Remember Jesus" }),
      h("p", { class: "b6-take", text: st.take }),
      h("p", { class: "b6-progress-text", text: "\u2b50 " + p.done + " of " + p.total + " done" }),
      nextIdx >= 0 ? h("button", { type: "button", class: "b6-btn gold", text: "Next story \u2192", onclick: function () { go(band, "story", STORIES[nextIdx].id); } }) : null,
      h("button", { type: "button", class: "b6-btn", text: "My Rewards", onclick: function () { go(band, "rewards"); } }),
      h("button", { type: "button", class: "b6-btn plain", text: "Home", onclick: function () { go(band); } })
    ]));
    qbox.scrollIntoView({ block: "nearest" });
  }

  // record a board completion using the existing queue format, then sync
  function award(activity) {
    var a = active();
    if (!a) return;
    var q = get("ward-queue", { completions: [] });
    if (!q || !Array.isArray(q.completions)) q = { completions: [] };
    var d = today();
    if (!q.completions.some(function (c) { return c.profileId === a.id && c.activity === activity && c.day === d; })) {
      q.completions.push({ profileId: a.id, activity: activity, day: d });
      set("ward-queue", q);
    }
    syncQueue();
  }
  var apiBase = null;
  function getApi() {
    if (apiBase != null) return Promise.resolve(apiBase);
    return fetch("./api-config.json", { cache: "no-cache", credentials: "omit" }).then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { apiBase = String((j && j.apiBaseUrl) || API_FALLBACK).replace(/\/+$/, ""); return apiBase; })
      .catch(function () { apiBase = ""; return ""; });
  }
  function post(path, body) {
    return getApi().then(function (base) {
      return fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit", body: JSON.stringify(body) });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error(j.error || "sync"); e.status = r.status; throw e; } return j; }); });
  }
  function syncQueue() {
    return getApi().then(function (base) {
      if (!base || navigator.onLine === false) return;
      var chain = Promise.resolve();
      profiles().profiles.forEach(function (p) {
        if (p.pending) chain = chain.then(function () {
          return post("/api/profile", { id: p.id, token: p.token, name: p.name, avatar: p.avatar, band: p.band }).then(function (res) {
            var all = profiles();
            all.profiles = all.profiles.map(function (x) { return x.id === p.id ? Object.assign({}, x, { id: res.id || x.id, token: res.token || x.token, pending: false }) : x; });
            if (all.activeId === p.id && res.id) all.activeId = res.id;
            set("ward-profiles", all);
          }).catch(function () {});
        });
      });
      return chain.then(function () {
        var q = get("ward-queue", { completions: [] });
        var left = [];
        var seq = Promise.resolve();
        (q.completions || []).forEach(function (c) {
          seq = seq.then(function () {
            var p = profiles().profiles.filter(function (x) { return x.id === c.profileId; })[0];
            if (!p) return;
            return post("/api/complete", { id: p.id, token: p.token, activity: c.activity, day: c.day }).catch(function (e) {
              if (e.status === 400 || e.status === 403) return;
              left.push(c);
            });
          });
        });
        return seq.then(function () { set("ward-queue", { completions: left }); });
      });
    });
  }

  function renderRewards(main, band) {
    var p = progress(band);
    var a = active();
    var j = p.journey;
    var st = sundayStreak(p.passport, p.mine);
    var cards = cardCount(j);
    main.replaceChildren();
    main.classList.add("b6-main");
    main.append(backBtn(band), h("h1", { class: "b6-h1", text: a ? a.name.split(" ")[0] + "\u2019s Rewards" : "My Rewards" }), currentAgeBar(band, "rewards"));
    if (!a) main.append(h("button", { type: "button", class: "b6-btn gold", text: "Add my first name to save rewards", onclick: function () { go(band, "join"); } }));
    var pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
    main.append(h("section", { class: "b6-card" }, [
      h("p", { class: "b6-big", text: p.done + " of " + p.total + " done" }),
      h("div", { class: "b6-bar big" }, [h("span", { class: "b6-bar-fill", style: "width:" + pct + "%" })]),
      h("p", { class: "b6-muted", text: "Every one teaches about Jesus Christ." })
    ]));
    // milestone path
    var path = h("div", { class: "b6-path" });
    BADGES.forEach(function (b) {
      var got = p.done >= b[0];
      path.append(h("div", { class: "b6-step" + (got ? " got" : "") }, [
        h("span", { class: "b6-step-icon", "aria-hidden": "true", text: got ? b[2] : "\ud83d\udd12" }),
        h("b", { text: b[1] }),
        h("span", { class: "b6-muted", text: b[0] + " done" })
      ]));
    });
    main.append(h("h2", { class: "b6-h2", text: "My badges" }), path);
    var gotBadges = BADGES.filter(function (b) { return p.done >= b[0]; });
    if (gotBadges.length) main.append(h("p", { class: "b6-take", text: gotBadges[gotBadges.length - 1][3] }));

    main.append(h("div", { class: "b6-stats" }, [
      h("div", { class: "b6-stat" }, [h("span", { class: "b6-stat-icon", text: "\ud83c\udfdb\ufe0f" }), h("b", { text: stones(j) + " / 24" }), h("span", { text: "Temple Stones" })]),
      h("div", { class: "b6-stat" }, [h("span", { class: "b6-stat-icon", text: "\ud83c\udccf" }), h("b", { text: String(cards) }), h("span", { text: "Cards" })]),
      h("div", { class: "b6-stat" }, [h("span", { class: "b6-stat-icon", text: "\u2600\ufe0f" }), h("b", { text: st.streak + (st.streak === 1 ? " Sunday" : " Sundays") }), h("span", { text: "in a row" })])
    ]));
    main.append(h("p", { class: "b6-muted center", text: st.streak ? "You keep coming back to learn of Jesus. Great job!" : "Come back any Sunday to learn more about Jesus." }));
    main.append(h("div", { class: "b6-row" }, [
      h("button", { type: "button", class: "b6-btn", text: "See my cards", onclick: function () { go(band, "cards"); } }),
      h("button", { type: "button", class: "b6-btn", text: "Disciples Board", onclick: function () { go(band, "board"); } })
    ]));
    siblingRow(main, band);
  }

  function siblingRow(main, band) {
    var all = profiles();
    if (!all.profiles.length) return;
    var row = h("div", { class: "b6-sibs" }, [h("span", { class: "b6-muted", text: "Who is playing?" })]);
    all.profiles.forEach(function (p) {
      row.append(h("button", { type: "button", class: "b6-sib" + (p.id === all.activeId ? " on" : ""), onclick: function () {
        all.activeId = p.id; set("ward-profiles", all);
        var playBand = profilePlayBand(p);
        if (playBand) boardState.band = playBand;
        if (playBand && playBand !== band) go(playBand, route().act); else { force = true; rerender(); }
      } }, [h("span", { "aria-hidden": "true", text: avatarEmoji(p.avatar) }), " " + p.name.split(" ")[0]]));
    });
    row.append(h("button", { type: "button", class: "b6-sib add", text: "+ Add", onclick: function () { go(band, "join", "new"); } }));
    main.append(row);
  }

  // ---------- join ----------
  function renderJoin(main, band, extra) {
    var a = extra === "new" ? null : active();
    var pick = { avatar: (a && a.avatar) || "star", band: (a && a.band) || band };
    main.replaceChildren();
    main.classList.add("b6-main");
    var input = h("input", { class: "b6-input", maxlength: "16", autocomplete: "off", autocapitalize: "words", placeholder: "Your first name", "aria-label": "First name", value: a ? a.name : "" });
    var status = h("p", { class: "b6-feedback", "aria-live": "polite" });
    var av = h("div", { class: "b6-avs" });
    function drawAv() {
      av.replaceChildren();
      AVATARS.forEach(function (x) {
        av.append(h("button", { type: "button", class: "b6-av" + (pick.avatar === x[0] ? " on" : ""), "aria-label": x[1], onclick: function () { pick.avatar = x[0]; drawAv(); } }, [
          h("span", { class: "b6-av-icon", "aria-hidden": "true", text: x[2] }), h("span", { text: x[1] })
        ]));
      });
    }
    drawAv();
    var ages = h("div", { class: "b6-ages" });
    function drawAges() {
      ages.replaceChildren();
      BANDS.forEach(function (b) {
        ages.append(h("button", { type: "button", class: "b6-age" + (pick.band === b.id ? " on" : ""), onclick: function () { pick.band = b.id; drawAges(); } }, [
          h("span", { "aria-hidden": "true", text: b.icon }), h("b", { text: b.label }), h("span", { text: "Ages " + b.ages })
        ]));
      });
    }
    drawAges();
    put(main, [
      backBtn(band, "board", "Back"),
      h("h1", { class: "b6-h1", text: a ? "My name" : "Join the Disciples Board" }),
      h("p", { class: "b6-muted", text: "Just your first name. No sign-in." }),
      input,
      h("button", { type: "button", class: "b6-btn gold big", text: a ? "Save" : "Join!", onclick: function () { var b = main.querySelector(".b6-join-bottom"); if (b) b.click(); } }),
      h("h2", { class: "b6-h2", text: "Pick a badge" }), av,
      h("h2", { class: "b6-h2", text: "How old are you?" }), ages,
      h("button", { type: "button", class: "b6-btn gold big b6-join-bottom", text: a ? "Save" : "Join!", onclick: function () {
        var name = String(input.value || "").trim().replace(/\s+/g, " ");
        if (!/^[A-Za-z][A-Za-z'\-]{0,14}( [A-Za-z]\.)?$/.test(name)) { status.textContent = "Please type just your first name."; return; }
        var all = profiles();
        var guestJourney = get("journey", null), guestPass = get("passport", null), guestKid = get("kid:guest", null);
        var rec;
        if (a) rec = Object.assign({}, a, { name: name, avatar: pick.avatar, band: pick.band, pending: true });
        else rec = { id: crypto.randomUUID(), token: crypto.randomUUID(), name: name, avatar: pick.avatar, band: pick.band, pending: true };
        if (!a) {
          if (guestJourney && !get("journey:" + rec.id, null)) set("journey:" + rec.id, guestJourney);
          if (guestPass && !get("passport:" + rec.id, null)) set("passport:" + rec.id, guestPass);
          if (guestKid && !get("kid:" + rec.id, null)) set("kid:" + rec.id, guestKid);
          var guestAof = get("aof:guest", null);
          if (guestAof && !get("aof:" + rec.id, null)) set("aof:" + rec.id, guestAof);
        }
        all.profiles = all.profiles.filter(function (x) { return x.id !== rec.id; }).concat([rec]).slice(-8);
        all.activeId = rec.id;
        set("ward-profiles", all);
        if (a) set("play-age:" + rec.id, { band: pick.band, profileBand: pick.band });
        status.textContent = "Welcome, " + name.split(" ")[0] + "!";
        post("/api/profile", { id: rec.id, token: rec.token, name: rec.name, avatar: rec.avatar, band: rec.band }).then(function (res) {
          var cur = profiles();
          cur.profiles = cur.profiles.map(function (x) { return x.id === rec.id ? Object.assign({}, x, { id: res.id || x.id, token: res.token || x.token, pending: false }) : x; });
          if (cur.activeId === rec.id && res.id) cur.activeId = res.id;
          set("ward-profiles", cur);
        }).catch(function () {}).then(function () { syncQueue(); });
        go(pick.band, "board");
      } }),
      status
    ]);
    setTimeout(function () { if (!a) input.focus(); }, 50);
  }

  // ---------- board ----------
  function rankLabel(points) {
    var s = Number(points) || 0;
    if (s >= 250) return "Disciple of Christ";
    if (s >= 150) return "Stripling Warrior";
    if (s >= 80) return "Iron Rod Explorer";
    if (s >= 30) return "Light Bearer";
    return "Seed Planter";
  }
  var boardState = { band: null, scope: "week" };
  function renderBoard(main, band) {
    var a = active();
    if (!boardState.band) boardState.band = (a && a.band) || band;
    main.replaceChildren();
    main.classList.add("b6-main");
    main.append(backBtn(band),
      h("h1", { class: "b6-h1 center", text: "Disciples Board" }),
      h("p", { class: "b6-muted center", text: "We are learning to follow Jesus Christ together!" }));
    if (!a) main.append(h("button", { type: "button", class: "b6-btn gold big", text: "\u2b50 Join with my first name", onclick: function () { go(band, "join"); } }));
    var chips = h("div", { class: "b6-chips" });
    BANDS.forEach(function (b) {
      chips.append(h("button", { type: "button", class: "b6-chip" + (boardState.band === b.id ? " on" : ""), text: b.label + " " + b.ages, onclick: function () { boardState.band = b.id; renderBoard(main, band); } }));
    });
    var scope = h("div", { class: "b6-chips" });
    [["week", "This Week"], ["all", "All Time"]].forEach(function (s) {
      scope.append(h("button", { type: "button", class: "b6-chip" + (boardState.scope === s[0] ? " on" : ""), text: s[1], onclick: function () { boardState.scope = s[0]; renderBoard(main, band); } }));
    });
    main.append(chips, scope);
    var body = h("div", { class: "b6-board" }, [h("p", { class: "b6-muted center", text: "Loading\u2026" })]);
    main.append(body);
    siblingRow(main, band);
    var wantBand = boardState.band, wantScope = boardState.scope;
    getApi().then(function (base) {
      return syncQueue().then(function () {
        var qs = new URLSearchParams({ band: wantBand, scope: wantScope });
        if (a) qs.set("me", a.id);
        return fetch(base + "/api/board?" + qs, { credentials: "omit", cache: "no-store" }).then(function (r) { if (!r.ok) throw new Error("offline"); return r.json(); });
      });
    }).then(function (data) {
      data = withoutTestProfiles(data);
      set("ward-board", data);
      drawBoard(body, data, a, false);
    }).catch(function () {
      var saved = get("ward-board", null);
      if (saved && saved.band === wantBand) drawBoard(body, saved, a, true);
      else { body.replaceChildren(h("p", { class: "b6-muted center", text: "The board will load when the phone is online." })); }
    });
  }
  var HIDDEN_TEST_PROFILE_IDS = ["2d8a71cf-80b8-4287-b909-3865d5a55162", "a5de257c-21ec-4605-9e1e-4723f34fbfb9"];
  function withoutTestProfiles(data) {
    if (!data || !Array.isArray(data.rows)) return data;
    return Object.assign({}, data, { rows: data.rows.filter(function (r) { return !r || HIDDEN_TEST_PROFILE_IDS.indexOf(r.id) < 0; }) });
  }
  function drawBoard(body, data, a, offline) {
    body.replaceChildren();
    data = withoutTestProfiles(data);
    var rows = (data.rows || []).slice();
    var goal = Number(data.goal) || 150, lit = Number(data.lit) || 0;
    body.append(h("section", { class: "b6-card center" }, [
      h("p", { class: "b6-kicker", text: "Light Up Bay 6" }),
      h("p", { class: "b6-big", text: lit >= goal ? "Goal reached! " + lit + " lights" : lit + " of " + goal }),
      h("div", { class: "b6-bar big" }, [h("span", { class: "b6-bar-fill", style: "width:" + Math.min(100, Math.round((lit / goal) * 100)) + "%" })]),
      h("p", { class: "b6-muted", text: "Every finished activity adds light for Christ." })
    ]));
    if (!rows.length) {
      body.append(h("p", { class: "b6-muted center", text: "No names yet. Be the first to finish something!" }));
      return;
    }
    var top = rows.slice(0, 3);
    var podium = h("div", { class: "b6-podium" });
    var order = [1, 0, 2];
    order.forEach(function (i) {
      var r = top[i];
      if (!r) { podium.append(h("div", { class: "b6-pod empty" })); return; }
      var me = a && r.id === a.id;
      podium.append(h("div", { class: "b6-pod p" + (i + 1) + (me ? " me" : "") }, [
        h("span", { class: "b6-pod-medal", "aria-hidden": "true", text: ["\ud83e\udd47", "\ud83e\udd48", "\ud83e\udd49"][i] }),
        h("span", { class: "b6-pod-av", "aria-hidden": "true", text: avatarEmoji(r.avatar) }),
        h("b", { text: r.name.split(" ")[0] + (me ? " (you)" : "") }),
        h("span", { class: "b6-pod-pts", text: "\u2b50 " + r.points }),
        h("span", { class: "b6-pod-rank", text: r.rank || rankLabel(r.points) }),
        h("div", { class: "b6-pod-base", text: String(i + 1) })
      ]));
    });
    body.append(podium);
    var list = h("div", { class: "b6-list" });
    var meShown = false;
    rows.forEach(function (r, i) {
      if (i < 3) { if (a && r.id === a.id) meShown = true; return; }
      var me = a && r.id === a.id;
      if (me) meShown = true;
      list.append(boardRow(i + 1, r, me));
    });
    if (a && !meShown) {
      var mineRow = rows.filter(function (r) { return r.id === a.id; })[0];
      list.append(h("p", { class: "b6-muted center", text: "You" }));
      if (mineRow) list.append(boardRow(rows.indexOf(mineRow) + 1, mineRow, true));
      else list.append(boardRow("\u2013", { name: a.name, avatar: a.avatar, points: 0 }, true));
    }
    body.append(list);
    if (offline) body.append(h("p", { class: "b6-muted center", text: "Showing the last saved board." }));
    body.append(h("p", { class: "b6-muted center", text: "Every name here is learning of Jesus Christ. Keep going!" }));
  }
  function boardRow(place, r, me) {
    return h("div", { class: "b6-brow" + (me ? " me" : "") }, [
      h("span", { class: "b6-place", text: String(place) }),
      h("span", { class: "b6-bav", "aria-hidden": "true", text: avatarEmoji(r.avatar) }),
      h("span", { class: "b6-bwho" }, [h("b", { text: r.name.split(" ")[0] + (me ? " (you)" : "") }), h("small", { text: r.rank || rankLabel(r.points) })]),
      h("span", { class: "b6-bpts", text: "\u2b50 " + (r.points || 0) })
    ]);
  }

  // ---------- age picker ----------
  function openAges(band) {
    var old = document.querySelector(".b6-sheet");
    if (old) return;
    var sheet = h("div", { class: "b6-sheet", role: "dialog", "aria-modal": "true", "aria-label": "Choose your age" }, [
      h("div", { class: "b6-sheet-card" }, [
        h("div", { class: "b6-sheet-top" }, [
          h("button", { type: "button", class: "b6-back", "aria-label": "Back", onclick: function () { navigateBack(); } }, [
            h("span", { "aria-hidden": "true", text: "\u2190" }), " Back"
          ])
        ]),
        h("h2", { class: "b6-h2", text: "How old are you?" })
      ].concat(BANDS.map(function (b) {
        return h("button", { type: "button", class: "b6-age big" + (b.id === band ? " on" : ""), onclick: function () { chooseAge(b.id, ""); } }, [
          h("span", { "aria-hidden": "true", text: b.icon }), h("b", { text: "Ages " + b.ages }), h("span", { text: b.label })
        ]);
      })))
    ]);
    sheet.addEventListener("click", function (e) { if (e.target === sheet) navigateBack(); });
    document.body.append(sheet);
    syncNavForClick();
    pushLayer("ages", function () { sheet.remove(); }, sheet);
    sheet.querySelector(".b6-back").focus({ preventScroll: true });
  }

  // ---------- chrome ----------
  var OURS = { "": 1, all: 1, rewards: 1, board: 1, join: 1, story: 1, aof: 1 };
  function decorateChrome(r) {
    var header = document.querySelector("#app header.top");
    if (header && !header.dataset.b6) {
      header.dataset.b6 = "1";
      var a = active();
      var b = BANDS.filter(function (x) { return x.id === r.band; })[0];
      var dim = get("dim", false) === true;
      header.replaceChildren(h("div", { class: "b6-top" }, [
        h("button", { type: "button", class: "b6-top-btn", "aria-label": "Change age", onclick: function () { openAges(r.band); } }, ["Ages " + b.ages]),
        h("span", { class: "b6-brand", text: "Bay 6 Disciples" }),
        h("button", { type: "button", class: "b6-top-btn", "aria-label": a ? "My name" : "Add my name", onclick: function () { go(r.band, "join"); } }, [a ? avatarEmoji(a.avatar) + " " + a.name.split(" ")[0] : "Add name"]),
        h("button", { type: "button", class: "b6-top-btn icon", "aria-label": dim ? "Turn chapel dim off" : "Chapel dim", "aria-pressed": dim ? "true" : "false", onclick: function () { set("dim", !dim); document.body.dataset.dim = !dim ? "on" : "off"; header.dataset.b6 = ""; force = true; rerender(); } }, [dim ? "\ud83c\udf19" : "\u2600\ufe0f"])
      ]));
    }
    var nav = document.querySelector("#app nav.tabbar");
    if (nav && !nav.dataset.b6) {
      nav.dataset.b6 = "1";
      var cur = r.act;
      var tabs = [["", "\ud83c\udfe0", "Home"], ["all", "\ud83c\udfae", "Play"], ["color", "\ud83c\udfa8", "Color"], ["rewards", "\ud83c\udfc6", "Rewards"], ["board", "\ud83c\udfc5", "Board"]];
      nav.replaceChildren();
      nav.classList.add("b6-tabs");
      tabs.forEach(function (t) {
        var on = t[0] === cur || (t[0] === "all" && cur === "story") || (t[0] === "" && cur === "aof") || (t[0] === "rewards" && cur === "cards") || (t[0] === "board" && cur === "join");
        if (t[0] === "color" && cur === "stickers") on = true;
        nav.append(h("button", { type: "button", class: "b6-tab" + (on ? " on" : ""), onclick: function () { go(r.band, t[0]); } }, [
          h("span", { class: "b6-tab-icon", "aria-hidden": "true", text: t[1] }), h("span", { text: t[2] })
        ]));
      });
    }
    // quiet: remove read-aloud (sound) and enlarge back buttons
    document.querySelectorAll("#app button").forEach(function (btn) {
      if ((btn.textContent || "").trim() === "Read aloud") btn.remove();
    });
    document.querySelectorAll("#app p").forEach(function (pp) {
      if (/Read aloud is optional/.test(pp.textContent || "")) pp.textContent = pp.textContent.replace(/\s*Read aloud is optional\.?/, "").replace(/tap Read aloud\.?/, "");
    });
    var back = document.querySelector("#app .back-btn");
    if (back && !back.dataset.b6) {
      back.dataset.b6 = "1";
      if (["board", "testimony", "vault", "passport", "profile", "sibling"].indexOf(r.act) >= 0 || r.act === "quests") {
        // keep existing behavior
      }
    }
  }

  function decorateNavigation(main, r) {
    var vaultBack = main.querySelector(".vault-stage > .back-btn");
    if (vaultBack) {
      if (!vaultBack.dataset.b6nested) {
        vaultBack.dataset.b6nested = "1";
        vaultBack.classList.add("b6-nested-back");
        if (!activeLayer) {
          syncNavForClick();
          pushLayer("vault", function (leftScreen) {
            if (!leftScreen && vaultBack.isConnected) vaultBack.click();
          }, vaultBack);
        }
      }
    }
    // Convert any generic close controls, without changing letters or marks used inside games.
    document.querySelectorAll("#app button").forEach(function (btn) {
      if (btn.classList.contains("b6-back") || btn.closest(".xw-keyboard, .word-keyboard, .keyboard, .xw-cell, .armor-cell, .sheep-cell")) return;
      var text = (btn.textContent || "").trim();
      var aria = (btn.getAttribute("aria-label") || "").trim();
      var isClose = /^(close|dismiss|exit)(\s|$)/i.test(aria) ||
        (/^(✕|✖|×|✗|✘|❌)$/.test(text) && (btn.classList.contains("close") || /close|dismiss/i.test(btn.className))) ||
        /^(close|✕|✖)$/i.test(text);
      if (isClose && !btn.dataset.b6close) {
        btn.dataset.b6close = "1";
        btn.textContent = "\u2190 Back";
        btn.setAttribute("aria-label", "Back");
        btn.classList.add("b6-back");
      }
    });
  }

  var mainNavigationReady = false;
  var busy = false;
  var force = false;
  var observer = null;
  function rerender() {
    if (busy) return;
    busy = true;
    if (observer) observer.disconnect();
    try {
      if (mainNavigationReady) {
        var m = document.querySelector("#app main.main");
        if (m) decorateNavigation(m, route());
      }
      var r = route();
      var main = document.querySelector("#app main.main");
      if (!main) return;
      decorateChrome(r);
      var sig = location.hash + "|" + kidKey() + "|" + (document.body.dataset.dim || "");
      if (OURS[r.act] && !force && main.dataset.b6sig === sig && main.classList.contains("b6-main")) return;
      force = false;
      if (OURS[r.act]) {
        main.dataset.b6sig = sig;
        main.classList.toggle("b6-home", r.act === "");
        if (r.act === "") renderHome(main, r.band);
        else if (r.act === "all") renderPlay(main, r.band);
        else if (r.act === "rewards") renderRewards(main, r.band);
        else if (r.act === "board") renderBoard(main, r.band);
        else if (r.act === "join") renderJoin(main, r.band, r.extra);
        else if (r.act === "story") renderStory(main, r.band, r.extra);
        else if (r.act === "aof") { if (window.B6AOF) B6AOF.render(main, r.band, r.extra); else renderHome(main, r.band); }
        window.scrollTo(0, 0);
      } else {
        main.classList.remove("b6-main");
        main.classList.remove("b6-home");
        addGameStrip(main, r);
      }
    } finally {
      busy = false;
      var app = document.getElementById("app");
      if (observer && app) observer.observe(app, { childList: true, subtree: true });
    }
  }
  function addGameStrip(main, r) {
    var p = progress(r.band);
    var existing = main.querySelector(".b6-strip-count");
    if (existing) {
      var label = "\u2b50 " + p.done + " of " + p.total;
      if (existing.textContent !== label) existing.textContent = label;
      return;
    }
    if (main.querySelector(".b6-strip")) return;
    var strip = h("div", { class: "b6-strip" }, [
      backBtn(r.band),
      h("span", { class: "b6-strip-count", text: "\u2b50 " + p.done + " of " + p.total })
    ]);
    main.insertBefore(strip, main.firstChild);
  }

  function start() {
    recordVisit();
    initHistory();
    mainNavigationReady = true;
    document.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("#app main > .back-btn, #app .victory-card button") : null;
      if (btn && (btn.matches("main > .back-btn") || (btn.textContent || "").trim() === "Back to Play")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        navigateBack();
      }
    }, true);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && activeLayer) {
        e.preventDefault();
        navigateBack();
      }
    });
    var app = document.getElementById("app");
    if (!app) return;
    observer = new MutationObserver(function () { rerender(); });
    observer.observe(app, { childList: true, subtree: true });
    window.addEventListener("hashchange", function () { recordVisit(); setTimeout(rerender, 0); });
    rerender();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(start, 0); });
  else setTimeout(start, 0);

  window.B6D = {
    progress: progress, catalog: catalog, award: award,
    backBtn: function () { return backBtn(); },
    ageBar: function (band, act, extra) { return currentAgeBar(band, act); }
  };
})();
