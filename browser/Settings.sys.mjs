// EmberTurtle's own settings: one place that names them, checks every value and applies it.
const { AboutNewTab } = ChromeUtils.importESModule("resource:///modules/AboutNewTab.sys.mjs");

const bool = Object.freeze(["on", "off"]);
const FEATURES = Object.freeze(["clock", "clock24", "turtle", "animations", "icons", "newtab", "workspaces"]);
const THEME_CODE = /^[dl](?:100|[1-9]?\d)(?:-[0-9a-f]{6}){1,5}$/;
const MAX_PINS = 60;

const setPref = name => value => Services.prefs.setStringPref(name, value);

const CHOICES = Object.freeze({
  theme: { values: ["ember", "oled", "grey", "blue", "custom"], apply: setPref("emberturtle.theme") },
  accent: { values: ["auto", "ember", "amber", "green", "blue", "pink", "white"], apply: setPref("emberturtle.accent") },
  search: { values: ["duckduckgo", "google"], apply: setPref("emberturtle.search") },
  tabs: { values: ["vertical", "horizontal"], apply: value => setTabLayout(value === "vertical") },
  density: {
    values: ["compact", "normal"],
    apply: value => Services.prefs.setIntPref("browser.uidensity", value === "compact" ? 1 : 0),
  },
  bookmarks: {
    values: ["show", "hide"],
    apply: value => setPref("browser.toolbars.bookmarks.visibility")(value === "show" ? "always" : "never"),
  },
});

// Horizontal tabs do not need the icon strip on the left. Firefox picks its own value when the
// layout changes, so ours is set right after.
function setTabLayout(vertical) {
  Services.prefs.setBoolPref("sidebar.verticalTabs", vertical);
  Services.prefs.setStringPref("sidebar.visibility", vertical ? "always-show" : "hide-launcher");
}

function cleanPin(pin) {
  if (!pin || typeof pin.name !== "string" || typeof pin.url !== "string" || pin.url.length > 2048) {
    return null;
  }
  const url = URL.parse(pin.url);
  const name = pin.name.trim().slice(0, 80);
  return name && url && ["https:", "http:"].includes(url.protocol) ? { name, url: url.href } : null;
}

export const Settings = {
  featureOn(name) {
    return Services.prefs.getBoolPref(`emberturtle.feature.${name}`, true);
  },

  // Returns true only when the name and the value are both known
  set(name, value) {
    if (typeof name !== "string" || typeof value !== "string") {
      return false;
    }
    if (name === "colors") {
      if (!THEME_CODE.test(value)) {
        return false;
      }
      Services.prefs.setStringPref("emberturtle.colors", value);
      Services.prefs.setStringPref("emberturtle.theme", "custom");
      return true;
    }
    if (name.startsWith("feature.")) {
      const feature = name.slice(8);
      if (!FEATURES.includes(feature) || !bool.includes(value)) {
        return false;
      }
      Services.prefs.setBoolPref(`emberturtle.feature.${feature}`, value === "on");
      return true;
    }
    const choice = Object.hasOwn(CHOICES, name) ? CHOICES[name] : null;
    if (!choice || !choice.values.includes(value)) {
      return false;
    }
    choice.apply(value);
    return true;
  },

  setPins(pins) {
    if (!Array.isArray(pins)) {
      return false;
    }
    // One bad entry must not cost the user the other pins
    const clean = pins.slice(0, MAX_PINS).map(cleanPin).filter(Boolean);
    if (pins.length && !clean.length) {
      return false;
    }
    Services.prefs.setStringPref("emberturtle.pins", JSON.stringify(clean));
    return true;
  },

  // null means "never saved here": the start page then hands over what 1.0 kept in its own storage
  getPins() {
    try {
      const saved = Services.prefs.getStringPref("emberturtle.pins", "");
      return saved ? JSON.parse(saved).map(cleanPin).filter(Boolean) : null;
    } catch (error) {
      console.error("EmberTurtle: saved pins are not readable", error);
      return [];
    }
  },

  snapshot() {
    const text = (name, fallback) => Services.prefs.getStringPref(name, fallback);
    return {
      theme: text("emberturtle.theme", "ember"),
      accent: text("emberturtle.accent", "auto"),
      colors: this.themeCode(),
      search: text("emberturtle.search", ""),
      tabs: Services.prefs.getBoolPref("sidebar.verticalTabs", true) ? "vertical" : "horizontal",
      density: Services.prefs.getIntPref("browser.uidensity", 1) === 1 ? "compact" : "normal",
      bookmarks: text("browser.toolbars.bookmarks.visibility", "never") === "always" ? "show" : "hide",
      features: Object.fromEntries(FEATURES.map(name => [name, this.featureOn(name)])),
      pins: this.getPins(),
    };
  },

  themeCode() {
    const code = Services.prefs.getStringPref("emberturtle.colors", "");
    return THEME_CODE.test(code) ? code : "";
  },

  applyNewTab(homeUrl) {
    if (!this.featureOn("newtab")) {
      if (AboutNewTab.newTabURL === homeUrl) {
        AboutNewTab.resetNewTabURL();
      }
      return;
    }
    if (AboutNewTab.newTabURLOverridden && AboutNewTab.newTabURL !== homeUrl) {
      return; // the user installed an extension with its own new tab page
    }
    AboutNewTab.newTabURL = homeUrl;
    if (AboutNewTab.initialized) {
      // Firefox now thinks an extension replaced the page and would use it in private windows too.
      // Taking that note back keeps Firefox's own private page there, without the user's pins.
      AboutNewTab._newTabURLOverridden = false;
    } else {
      // Firefox sets its own page up a moment later and respects ours only while the note is there
      const again = () => {
        Services.obs.removeObserver(again, "browser-delayed-startup-finished");
        this.applyNewTab(homeUrl);
      };
      Services.obs.addObserver(again, "browser-delayed-startup-finished");
    }
  },

  // Once, for people who chose horizontal tabs before 1.0.1. Later changes in Settings are kept.
  hideOldStrip() {
    const done = "emberturtle.migration.horizontalStrip";
    if (Services.prefs.getBoolPref(done, false)) {
      return;
    }
    Services.prefs.setBoolPref(done, true);
    if (!Services.prefs.getBoolPref("sidebar.verticalTabs", true)) {
      setTabLayout(false);
    }
  },
};
