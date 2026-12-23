// Starts EmberTurtle's own features inside the browser. Loaded once by emberturtle.cfg.
const load = name => ChromeUtils.importESModule(`resource://emberturtle/${name}.sys.mjs`)[name];

// One broken feature must never stop the browser or the other features, so each one is loaded
// and started on its own
function safely(what, action) {
  try {
    action();
  } catch (error) {
    console.error(`EmberTurtle: ${what} failed`, error);
  }
}

export const EmberTurtle = {
  homeUrl: "",
  version: "",

  start(homeUrl, version) {
    this.homeUrl = homeUrl;
    this.version = version;
    safely("start page address", () => this.hideStartPageAddress());
    safely("start page channel", () => this.registerChannel());
    safely("tab strip", () => load("Settings").hideOldStrip());
    safely("theme", () => load("Themes").apply());
    safely("new tab page", () => load("Settings").applyNewTab(homeUrl));
    safely("workspaces", () => load("Workspaces").start());
    Services.prefs.addObserver("emberturtle.", (subject, topic, name) => this.onChange(name));
  },

  onChange(name) {
    if (["emberturtle.theme", "emberturtle.colors", "emberturtle.accent"].includes(name)) {
      safely("theme", () => load("Themes").apply());
    } else if (name === "emberturtle.feature.newtab") {
      safely("new tab page", () => load("Settings").applyNewTab(this.homeUrl));
    } else if (name === "emberturtle.feature.workspaces") {
      safely("workspaces", () => load("Workspaces").refresh());
    }
  },

  // Firefox keeps the address bar empty on its own start pages. Add ours to that list in every window.
  hideStartPageAddress() {
    Services.ww.registerNotification((win, topic) => {
      if (topic === "domwindowopened") {
        win.addEventListener("DOMContentLoaded", () => win.gInitialPages?.push(this.homeUrl), { once: true });
      }
    });
  },

  registerChannel() {
    ChromeUtils.registerWindowActor("EmberTurtleStart", {
      // Our promise to Firefox: the parent side trusts nothing it receives (see StartPageParent)
      safeForUntrustedWebProcess: true,
      remoteTypes: ["file"],
      matches: ["file:///*"],
      parent: { esModuleURI: "resource://emberturtle/StartPageParent.sys.mjs" },
      child: {
        esModuleURI: "resource://emberturtle/StartPageChild.sys.mjs",
        events: { "EmberTurtle:Request": { capture: true, wantUntrusted: true } },
      },
    });
  },
};
