/* Shows the theme in the link. The colors are in the part after "#", which browsers never send to a server. */
(function () {
  "use strict";
  var NAMES = { base: "base", surface: "surface", raised: "raised", border: "border", text: "text", muted: "muted", accent: "accent", onAccent: "on-accent", gradient: "gradient" };
  var copy = document.getElementById("copy");

  function show() {
    var code = EmberPalette.fromText(location.hash), theme = code && EmberPalette.build(code);
    document.getElementById("preview").hidden = copy.hidden = !theme;
    if (!theme) {
      document.getElementById("title").textContent = "This theme link is not complete";
      document.getElementById("intro").textContent = "Ask for the link again, or make your own theme in EmberTurtle.";
      document.getElementById("how").textContent = "In EmberTurtle, open a new tab, then Customize and Theme editor.";
      return;
    }
    Object.keys(NAMES).forEach(function (n) { document.documentElement.style.setProperty("--" + NAMES[n], theme[n]); });
    document.documentElement.style.colorScheme = theme.dark ? "dark" : "light";
  }
  copy.addEventListener("click", function () {
    navigator.clipboard.writeText(location.href).then(function () { copy.textContent = "Copied"; }, function () { copy.textContent = "Copy it from the address bar"; });
  });
  window.addEventListener("hashchange", function () { location.reload(); });
  show();
})();
