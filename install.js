/* Install App button: one-tap install where the browser allows it, step-by-step help where it doesn't (iOS, Safari, Firefox). */
(function () {
  var deferred = null;
  var ua = navigator.userAgent;
  var isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isAndroid = /android/i.test(ua);
  var isFirefox = /firefox|fxios/i.test(ua);
  var isEdge = /edg/i.test(ua);
  var isSafariMac = !isIOS && /safari/i.test(ua) && !/chrome|chromium|crios|edg|android/i.test(ua);

  function installed() {
    try {
      return matchMedia("(display-mode: standalone)").matches ||
             matchMedia("(display-mode: window-controls-overlay)").matches ||
             navigator.standalone === true;
    } catch (e) { return false; }
  }
  function refresh() {
    var hide = installed();
    document.querySelectorAll(".installBtn").forEach(function (b) { b.hidden = hide; });
  }
  function say(t) { if (typeof toast === "function") toast(t); }

  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; });
  addEventListener("appinstalled", function () { deferred = null; refresh(); closeHelp(); say("Study Game installed"); });
  try { matchMedia("(display-mode: standalone)").addEventListener("change", refresh); } catch (e) {}

  var svgShare = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

  function steps() {
    if (location.protocol === "file:") {
      return { title: "Open the website first", list: ["Installing only works from the hosted website (https), not from a file on your computer.", "Open the Study Game link in your browser, then tap Install App again."] };
    }
    if (isIOS) {
      return { title: "Add to your Home Screen", list: [
        "Open this page in <b>Safari</b> (or tap the menu in your browser if it has one).",
        "Tap the <b>Share</b> button " + svgShare + " at the bottom (or top) of the screen.",
        "Scroll down and tap <b>Add to Home Screen</b>.",
        "Tap <b>Add</b>. Study Game now opens like a normal app."] };
    }
    if (isAndroid) {
      return { title: "Install on your phone", list: [
        "Tap the <b>&#8942; menu</b> in the top corner of your browser.",
        "Tap <b>Install app</b> (or <b>Add to Home screen</b>).",
        "Confirm. Study Game appears on your home screen."] };
    }
    if (isSafariMac) {
      return { title: "Add to your Dock", list: [
        "In the menu bar, click <b>File</b>.",
        "Choose <b>Add to Dock&hellip;</b> (needs macOS Sonoma or newer).",
        "Click <b>Add</b>."] };
    }
    if (isFirefox) {
      return { title: "Your browser can't install apps", list: [
        "Firefox on desktop doesn't support installing web apps.",
        "Open Study Game in <b>Chrome</b> or <b>Edge</b> and tap Install App there, or on Android use Firefox's menu &rarr; <b>Install</b>."] };
    }
    return { title: "Install on your computer", list: [
      "Look for the <b>install icon</b> at the right end of the address bar and click it.",
      isEdge ? "Or open the <b>&hellip; menu</b> &rarr; <b>Apps</b> &rarr; <b>Install this site as an app</b>." : "Or open the <b>&#8942; menu</b> &rarr; <b>Cast, save and share</b> &rarr; <b>Install page as app</b>.",
      "Click <b>Install</b>. Study Game opens in its own window and can be pinned to your taskbar or Start menu."] };
  }

  var lastFocus = null;
  function closeHelp() {
    var m = document.getElementById("installHelp");
    if (m) { m.remove(); document.removeEventListener("keydown", onKey); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  }
  function onKey(e) { if (e.key === "Escape") closeHelp(); }
  function showHelp() {
    closeHelp();
    lastFocus = document.activeElement;
    var s = steps();
    var m = document.createElement("div");
    m.id = "installHelp";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-labelledby", "installHelpT");
    m.innerHTML = '<div class="ih-box"><button class="ih-x" aria-label="Close">&times;</button>' +
      '<img src="icon-192.png" alt="" width="48" height="48">' +
      '<h3 id="installHelpT">' + s.title + '</h3>' +
      '<ol>' + s.list.map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ol>' +
      '<button class="btn ih-ok">Got it</button></div>';
    m.addEventListener("click", function (e) { if (e.target === m || e.target.closest(".ih-x,.ih-ok")) closeHelp(); });
    document.body.appendChild(m);
    document.addEventListener("keydown", onKey);
    m.querySelector(".ih-ok").focus();
  }

  window.sgInstall = function () {
    if (installed()) { say("Study Game is already installed"); return; }
    if (deferred) {
      var p = deferred; deferred = null;
      p.prompt();
      p.userChoice.then(function (c) { if (c && c.outcome === "accepted") say("Installing Study Game\u2026"); }).catch(function () {});
      return;
    }
    showHelp();
  };

  document.addEventListener("click", function (e) {
    if (e.target.closest(".installBtn")) { e.preventDefault(); window.sgInstall(); }
  });
  refresh();
})();
