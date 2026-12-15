/* Keyboard shortcut blocker + optional Focus mode.
   Blocks right-click, Ctrl/Cmd/Alt combos (Ctrl+I, Ctrl+U, Ctrl+S, Ctrl+Shift+I, Alt+Left...), F1-F12 and the context-menu key.
   Normal typing, Tab, Enter, Space, arrows and Esc keep working. Copy/paste/undo still work inside text fields.
   Browsers do NOT let any web page block Ctrl+W, Ctrl+T, Ctrl+N, Ctrl+Tab, Alt+F4 or the Windows key; for those we
   ask for confirmation while a round is running, and Focus mode asks the browser to capture them where supported. */
(function () {
  var KEY = "sg_noshort";
  var EDIT_OK = { a: 1, c: 1, v: 1, x: 1, z: 1, y: 1 };
  var lastHint = 0;

  function enabled() { try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; } }
  function setEnabled(v) { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (e) {} }
  function say(t) { if (typeof toast === "function") toast(t); }

  function editable(t) {
    if (!t || !t.tagName) return false;
    if (t.isContentEditable) return true;
    if (/^textarea$/i.test(t.tagName)) return true;
    return /^input$/i.test(t.tagName) && !/^(checkbox|radio|button|submit|reset|range|file|color)$/i.test(t.type || "");
  }

  function onKey(e) {
    if (!enabled()) return;
    if (e.getModifierState && e.getModifierState("AltGraph")) return;   // AltGr is how some layouts type @ € etc.
    var k = String(e.key || "").toLowerCase();
    var ed = editable(e.target);
    var block = false;

    if (e.ctrlKey || e.metaKey) {
      var ok = ed && !e.altKey && EDIT_OK[k] && (!e.shiftKey || k === "z");   // copy / paste / cut / select all / undo in inputs
      block = !ok;
    } else if (e.altKey) {
      block = !(ed && k.length === 1);                                         // Mac Option+key types symbols
    } else if (/^f([1-9]|1[0-2])$/.test(k) || k === "contextmenu") {
      block = true;
    }

    if (block) {
      e.preventDefault();
      e.stopImmediatePropagation();
      var now = Date.now();
      if (now - lastHint > 4000) { lastHint = now; say("Keyboard shortcuts are turned off"); }
    }
  }
  addEventListener("keydown", onKey, true);

  // Right-click / long-press menu (which holds "Inspect" and "View source"). Left open inside text fields so Paste still works.
  addEventListener("contextmenu", function (e) {
    if (!enabled() || editable(e.target)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var now = Date.now();
    if (now - lastHint > 4000) { lastHint = now; say("Right-click is turned off"); }
  }, true);

  // Ctrl+W / Alt+F4 / refresh can't be blocked, so confirm before leaving in the middle of a round.
  addEventListener("beforeunload", function (e) {
    if (!enabled()) return;
    try {
      var app = document.getElementById("app");
      if (app && !app.classList.contains("hidden") && S.started && !S.done) { e.preventDefault(); e.returnValue = ""; return ""; }
    } catch (err) {}
  });

  // ---- Focus mode: fullscreen + Keyboard Lock (Chrome / Edge). Best effort; other browsers just get fullscreen. ----
  function fs() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function focusOn() {
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) { say("Fullscreen isn't supported in this browser"); return; }
    Promise.resolve(req.call(el)).then(function () {
      if (navigator.keyboard && navigator.keyboard.lock) {
        navigator.keyboard.lock().catch(function () {});
      }
      say("Focus mode on. Hold Esc to exit");
    }).catch(function () { say("Couldn't enter fullscreen"); });
  }
  function focusOff() {
    try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch (e) {}
    var ex = document.exitFullscreen || document.webkitExitFullscreen;
    if (ex && fs()) ex.call(document);
  }
  document.addEventListener("fullscreenchange", function () {
    if (!fs()) { try { navigator.keyboard && navigator.keyboard.unlock && navigator.keyboard.unlock(); } catch (e) {} }
    sync();
  });

  window.sgShortLabel = function () { return "Shortcut blocking: " + (enabled() ? "On" : "Off"); };
  function sync() {
    var b = document.getElementById("shortTog");
    if (b) { b.textContent = window.sgShortLabel(); b.setAttribute("aria-checked", enabled() ? "true" : "false"); }
    var f = document.getElementById("focusBtn");
    if (f) f.textContent = fs() ? "Exit focus mode" : "Focus mode";
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest("#shortTog")) { setEnabled(!enabled()); sync(); say(enabled() ? "Shortcuts blocked" : "Shortcuts allowed"); }
    else if (e.target.closest("#focusBtn")) { fs() ? focusOff() : focusOn(); }
  });
})();