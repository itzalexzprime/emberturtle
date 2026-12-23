// Turns the colors from the theme editor into a style sheet for the browser window and its own pages.
const { Settings } = ChromeUtils.importESModule("resource://emberturtle/Settings.sys.mjs");

const ACCENTS = Object.freeze({
  ember: "#e8742a", amber: "#f2a65a", green: "#3fb27f", blue: "#4c9bff", pink: "#e5619a", white: "#f2f2f2",
});
const scope = {};
Services.scriptloader.loadSubScript("resource://emberturtle/palette.js", scope);

const sheets = Cc["@mozilla.org/content/style-sheet-service;1"].getService(Ci.nsIStyleSheetService);
let current = null;

function buildSheet(code, accentName) {
  const p = scope.EmberPalette.build(code, ACCENTS[accentName]);
  const vars = {
    base: p.base, side: p.base, surface: p.surface, raised: p.raised, border: p.border, text: p.text,
    muted: p.muted, ember: p.accent, accent: p.accent, "on-accent": p.onAccent, gradient: p.gradient, chrome: "transparent",
  };
  const rules = Object.entries(vars).map(([name, value]) => `--et-${name}: ${value} !important;`).join(" ");
  // Not about:blank or about:srcdoc: those are frames of websites, which could read the colors from them
  return `@-moz-document url("chrome://browser/content/browser.xhtml"), regexp("about:(?!blank|srcdoc).*") {
    :root { color-scheme: ${p.dark ? "dark" : "light"} !important; ${rules} } }`;
}

function swap(css) {
  const next = css ? Services.io.newURI("data:text/css;charset=utf-8," + encodeURIComponent(css)) : null;
  if (next?.spec === current?.spec) {
    return;
  }
  if (next) {
    sheets.loadAndRegisterSheet(next, sheets.USER_SHEET);
  }
  if (current) {
    sheets.unregisterSheet(current, sheets.USER_SHEET);
  }
  current = next;
}

export const Themes = {
  apply() {
    const code = Settings.themeCode();
    const custom = Services.prefs.getStringPref("emberturtle.theme", "ember") === "custom" && code;
    swap(custom ? buildSheet(code, Services.prefs.getStringPref("emberturtle.accent", "auto")) : null);
  },
};
