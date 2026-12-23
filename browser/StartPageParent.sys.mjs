// The browser side of the start page. Every request is treated as untrusted: only the start page
// itself, in a normal tab, is answered, and every value is checked in Settings.sys.mjs.
const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  EmberTurtle: "resource://emberturtle/EmberTurtle.sys.mjs",
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
  Settings: "resource://emberturtle/Settings.sys.mjs",
  Updates: "resource://emberturtle/Updates.sys.mjs",
});

const WATCHED = ["emberturtle.", "sidebar.verticalTabs", "browser.uidensity", "browser.toolbars.bookmarks.visibility"];
const MAX_ICON_LENGTH = 200000;

async function blockedTrackers() {
  try {
    const service = Cc["@mozilla.org/tracking-db-service;1"].getService(Ci.nsITrackingDBService);
    return (await service.sumAllEvents()) || 0;
  } catch (error) {
    console.error("EmberTurtle: tracker count is not available", error);
    return 0;
  }
}

// Icons the browser already saved when the user visited a site. Nothing is requested from the internet.
async function savedIcon(url) {
  try {
    const page = Services.io.newURI(url);
    if (!page.schemeIs("https") && !page.schemeIs("http")) {
      return null;
    }
    const icon = await lazy.PlacesUtils.favicons.getFaviconForPage(page, 64);
    const data = icon?.dataURI?.spec;
    return data?.startsWith("data:image/") && data.length < MAX_ICON_LENGTH ? data : null;
  } catch {
    return null;
  }
}

async function savedIcons(urls) {
  if (!Array.isArray(urls)) {
    return {};
  }
  // Only for pinned sites, so this can not be used to ask which other sites were visited
  const pinned = new Set((lazy.Settings.getPins() ?? []).map(pin => pin.url));
  const wanted = [...new Set(urls)].filter(url => pinned.has(url));
  const icons = await Promise.all(wanted.map(savedIcon));
  return Object.fromEntries(wanted.map((url, i) => [url, icons[i]]).filter(([, icon]) => icon));
}

export class EmberTurtleStartParent extends JSWindowActorParent {
  #observer = null;
  #pending = false;

  actorCreated() {
    // One action can change several settings: tell the page once, when all of them are in place
    this.#observer = () => {
      if (this.#pending) {
        return;
      }
      this.#pending = true;
      Services.tm.dispatchToMainThread(() => {
        this.#pending = false;
        if (this.#observer && this.#isStartPage()) {
          this.sendAsyncMessage("changed", lazy.Settings.snapshot());
        }
      });
    };
    WATCHED.forEach(name => Services.prefs.addObserver(name, this.#observer));
  }

  didDestroy() {
    if (this.#observer) {
      WATCHED.forEach(name => Services.prefs.removeObserver(name, this.#observer));
      this.#observer = null;
    }
  }

  #isStartPage() {
    const page = this.manager?.documentURI;
    return !!page && !this.browsingContext?.parent && page.specIgnoringRef === lazy.EmberTurtle.homeUrl;
  }

  async receiveMessage({ name, data }) {
    if (name !== "request" || !this.#isStartPage()) {
      return null;
    }
    const { type, value, clicked } = data;
    switch (type) {
      case "state": {
        // Count first: the settings must be read last, or they could be old when they arrive
        const blocked = await blockedTrackers();
        return { ...lazy.Settings.snapshot(), version: lazy.EmberTurtle.version, blocked };
      }
      case "set":
        return lazy.Settings.set(value?.name, value?.value);
      case "pins":
        return lazy.Settings.setPins(value);
      case "icons":
        return savedIcons(value);
      case "update":
        // The only request that uses the internet, so it needs a real click
        return clicked ? lazy.Updates.check(lazy.EmberTurtle.version) : null;
      default:
        return null;
    }
  }
}
