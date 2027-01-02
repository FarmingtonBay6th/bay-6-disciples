/* Bay 6 Disciples · natural narration (Jan 1, 2027).
   Plays pre-recorded clips (ElevenLabs, a sweet girl's voice) listed in audio/manifest.json.
   Audio only plays when a child taps Listen. One clip at a time. Stops when leaving the screen.
   Falls back to the browser voice only if a clip is missing or cannot play. */
(function () {
  "use strict";
  var BASE = new URL(".", document.currentScript ? document.currentScript.src : location.href).href;
  var manifest = null, manifestPromise = null;
  var audio = null;
  var current = null; // { owner, ids, index, fallbackText, onState }
  var canSpeak = typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined";
  var synthActive = false;

  function loadManifest() {
    if (manifestPromise) return manifestPromise;
    manifestPromise = fetch(BASE + "audio/manifest.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { manifest = j; return j; })
      .catch(function () { manifest = null; return null; });
    return manifestPromise;
  }

  function clipFor(id) {
    if (!manifest || !manifest.items) return null;
    var it = manifest.items[id];
    if (!it) return null;
    return typeof it === "string" ? it : (it.girl || it.file || null);
  }

  function getAudio() {
    if (audio) return audio;
    audio = new Audio();
    audio.preload = "auto";
    audio.setAttribute("playsinline", "");
    audio.addEventListener("ended", function () {
      if (!current || current.mode !== "audio") return;
      current.index++;
      if (current.index < current.ids.length) playIndex();
      else finish();
    });
    audio.addEventListener("error", function () {
      if (current && current.mode === "audio") fallback();
    });
    return audio;
  }

  function emit(state) {
    if (current && current.onState) { try { current.onState(state); } catch (e) {} }
  }

  function stopAudioEl() {
    if (!audio) return;
    try { audio.pause(); } catch (e) {}
    try { audio.removeAttribute("src"); audio.load(); } catch (e) {}
  }
  function stopSynth() {
    if (canSpeak && synthActive) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    synthActive = false;
  }

  function finish() {
    var c = current;
    current = null;
    stopAudioEl();
    stopSynth();
    if (c && c.onState) { try { c.onState("idle"); } catch (e) {} }
  }

  function stop() { if (current) finish(); else { stopAudioEl(); stopSynth(); } }

  function fallback() {
    if (!current) return;
    stopAudioEl();
    if (!canSpeak) { finish(); return; }
    current.mode = "synth";
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(current.fallbackText || "").replace(/\u2014/g, ", "));
      u.lang = "en-US"; u.rate = 0.85; u.pitch = 1;
      u.onend = function () { if (current && current.mode === "synth") finish(); };
      u.onerror = function () { if (current && current.mode === "synth") finish(); };
      synthActive = true;
      emit("playing");
      window.speechSynthesis.speak(u);
    } catch (e) { finish(); }
  }

  function playIndex() {
    if (!current) return;
    var file = clipFor(current.ids[current.index]);
    if (!file) { fallback(); return; }
    var a = getAudio();
    current.mode = "audio";
    a.src = BASE + file;
    var p = a.play();
    if (p && p.catch) p.catch(function (err) {
      // A pause/stop right after play() rejects with AbortError; ignore that.
      if (err && err.name === "AbortError") return;
      if (current && current.mode === "audio") fallback();
    });
  }

  // Start playing ids (in order) for owner. Returns nothing; state comes via onState.
  function play(owner, ids, fallbackText, onState) {
    stop();
    current = { owner: owner, ids: ids.slice(), index: 0, fallbackText: fallbackText, onState: onState, mode: "loading" };
    var mine = current;
    emit("playing");
    loadManifest().then(function () {
      if (current !== mine) return;
      playIndex();
    });
  }

  function pause() {
    if (!current) return;
    if (current.mode === "audio" && audio) { try { audio.pause(); } catch (e) {} emit("paused"); }
    else if (current.mode === "synth" && canSpeak) { try { window.speechSynthesis.pause(); } catch (e) {} emit("paused"); }
  }
  function resume() {
    if (!current) return;
    if (current.mode === "audio" && audio) {
      var p = audio.play();
      if (p && p.catch) p.catch(function () {});
      emit("playing");
    } else if (current.mode === "synth" && canSpeak) { try { window.speechSynthesis.resume(); } catch (e) {} emit("playing"); }
    else emit("playing");
  }

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "class") e.className = attrs[k];
      else if (k === "text") e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { e.append(c); });
    return e;
  }

  /* Listen control: [Listen] and, while active, [Stop].
     Listen -> plays. While playing it reads "Pause"; while paused it reads "Listen" (resume). */
  function controls(ids, fallbackText, opts) {
    opts = opts || {};
    var state = "idle";
    var label = el("span", { class: "b6n-label", text: "Listen" });
    var icon = el("span", { "aria-hidden": "true", text: "\ud83d\udd0a" });
    var btn = el("button", { type: "button", class: "aof-listen b6n-listen" + (opts.cls ? " " + opts.cls : ""), "aria-pressed": "false" }, [icon, label]);
    var stopBtn = el("button", { type: "button", class: "b6n-stop", text: "Stop", "aria-label": "Stop listening" });
    stopBtn.hidden = true;
    var wrap = el("div", { class: "b6n-controls" }, [btn, stopBtn]);
    var owner = {};

    function set(s) {
      state = s;
      var active = s !== "idle";
      btn.setAttribute("aria-pressed", s === "playing" ? "true" : "false");
      label.textContent = s === "playing" ? "Pause" : "Listen";
      icon.textContent = s === "playing" ? "\u23f8\ufe0f" : "\ud83d\udd0a";
      stopBtn.hidden = !active;
    }
    btn.addEventListener("click", function () {
      if (state === "idle" || !current || current.owner !== owner) {
        play(owner, ids, fallbackText, set);
      } else if (state === "playing") {
        pause();
      } else {
        resume();
      }
    });
    stopBtn.addEventListener("click", function () {
      if (current && current.owner === owner) stop();
      set("idle");
    });
    return wrap;
  }

  window.addEventListener("hashchange", stop);
  window.addEventListener("popstate", stop);
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); });

  loadManifest();

  window.B6Voice = {
    controls: controls,
    stop: stop,
    clipFor: clipFor,
    manifest: function () { return manifest; },
    audio: function () { return audio; },
    supported: true
  };
})();
