/* Builds a complete, readable theme from 1 to 5 colors.
   Used by the start page, the browser (Themes.sys.mjs) and the website's theme page.
   Theme code: d or l (dark or light), strength 0-100, then the colors. Example: d60-e8742a-4c9bff */
var EmberPalette = (function () {
  "use strict";
  var CODE = /^([dl])(100|[1-9]?\d)((?:-[0-9a-f]{6}){1,5})$/;

  function parse(code) {
    var m = typeof code === "string" ? CODE.exec(code) : null;
    if (!m) return null;
    return { dark: m[1] === "d", strength: Number(m[2]), colors: m[3].slice(1).split("-").map(function (c) { return "#" + c; }) };
  }
  function format(theme) {
    var code = (theme.dark ? "d" : "l") + Math.round(theme.strength) + "-" +
      theme.colors.map(function (c) { return c.replace("#", "").toLowerCase(); }).join("-");
    return CODE.test(code) ? code : null;
  }
  // Accepts a full share link or the bare code
  function fromText(text) {
    var m = /(?:^|#)([dl]\d{1,3}(?:-[0-9a-f]{6}){1,5})$/i.exec(String(text).trim());
    var code = m ? m[1].toLowerCase() : null;
    return parse(code) ? code : null;
  }

  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }
  function hex(c) { return "#" + c.map(function (v) { return Math.round(v).toString(16).padStart(2, "0"); }).join(""); }
  // amount 0 gives a, 1 gives b
  function mix(a, b, amount) {
    var x = rgb(a), y = rgb(b);
    return hex(x.map(function (v, i) { return v + (y[i] - v) * amount; }));
  }
  function luminance(color) {
    var c = rgb(color).map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  function vividness(color) { var c = rgb(color); return Math.max.apply(null, c) - Math.min.apply(null, c); }

  // Moves a color toward another until it reads well on every given background
  function push(color, toward, backgrounds, wanted) {
    for (var step = 0; step <= 20; step++) {
      var candidate = mix(color, toward, step / 20);
      if (backgrounds.every(function (b) { return contrast(candidate, b) >= wanted; })) return candidate;
    }
    return toward;
  }

  function build(code, accentOverride) {
    var theme = parse(code);
    if (!theme) return null;
    var average = hex([0, 1, 2].map(function (i) {
      return theme.colors.reduce(function (sum, c) { return sum + rgb(c)[i]; }, 0) / theme.colors.length;
    }));
    var ground = theme.dark ? "#0e0e0f" : "#ffffff", ink = theme.dark ? "#ffffff" : "#000000";
    var base = mix(ground, average, theme.dark ? 0.07 : 0.06);
    var text = mix(ink, average, 0.08);
    // The gradient gets the chosen colors, but never so strongly that text on it gets hard to read
    var stops = theme.colors.map(function (c) {
      return push(mix(base, c, theme.strength / 100 * 0.6), base, [text], 7);
    });
    if (stops.length === 1) stops = [stops[0], base];
    var surface = mix(base, text, 0.06), raised = mix(base, text, 0.12);
    var vivid = theme.colors.reduce(function (best, c) { return vividness(c) > vividness(best) ? c : best; });
    var accent = push(accentOverride || vivid, ink, [base, raised].concat(stops), 3);
    return {
      dark: theme.dark, base: base, surface: surface, raised: raised, border: mix(base, text, 0.2), text: text,
      muted: push(mix(text, base, 0.4), text, [raised].concat(stops), 4.5),
      accent: accent, onAccent: contrast(accent, "#000000") >= contrast(accent, "#ffffff") ? "#000000" : "#ffffff",
      stops: stops, gradient: "linear-gradient(135deg, " + stops.join(", ") + ")"
    };
  }

  return { parse: parse, format: format, fromText: fromText, build: build, contrast: contrast };
})();
if (typeof module !== "undefined") module.exports = EmberPalette;
