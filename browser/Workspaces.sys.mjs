// Workspaces: separate sets of tabs in one window. Tabs of other workspaces are hidden, never closed.
// Pinned tabs are shown in every workspace. Private windows and popups have no workspaces.
const { SessionStore } = ChromeUtils.importESModule("moz-src:///browser/components/sessionstore/SessionStore.sys.mjs");
const { Settings } = ChromeUtils.importESModule("resource://emberturtle/Settings.sys.mjs");
const { TabGuards } = ChromeUtils.importESModule("resource://emberturtle/TabGuards.sys.mjs");
const { WorkspaceMenus } = ChromeUtils.importESModule("resource://emberturtle/WorkspaceMenus.sys.mjs");
const { PrivateBrowsingUtils } = ChromeUtils.importESModule("resource://gre/modules/PrivateBrowsingUtils.sys.mjs");

const LIST = "emberturtle.workspaces";
const KEY = "emberturtle-workspace";
const HIDDEN_BY = "emberturtle";
const LAST_TAB = "browser.tabs.closeWindowWithLastTab";
const MAX = 9;
const TAB_EVENTS = ["TabOpen", "TabSelect", "TabUnpinned", "SSTabRestoring"];

class WindowWorkspaces {
  #restoring = false;
  #lastTab = new Map();

  constructor(win) {
    this.win = win;
    this.active = Workspaces.known(SessionStore.getCustomWindowValue(win, KEY));
    TAB_EVENTS.forEach(name => win.gBrowser.tabContainer.addEventListener(name, this));
    win.addEventListener("SSWindowStateBusy", this);
    win.addEventListener("SSWindowStateReady", this);
    win.addEventListener("keydown", this, true);
    // Tabs that were open before workspaces started belong to the active one
    this.tabs.filter(tab => !this.#saved(tab)).forEach(tab => this.assign(tab, this.active));
    this.sync();
  }

  get gBrowser() {
    return this.win.gBrowser;
  }

  get tabs() {
    return Array.from(this.gBrowser.tabs).filter(tab => !tab.closing);
  }

  #saved(tab) {
    return SessionStore.getCustomTabValue(tab, KEY);
  }

  workspaceOf(tab) {
    return Workspaces.known(this.#saved(tab));
  }

  assign(tab, id) {
    SessionStore.setCustomTabValue(tab, KEY, id);
  }

  tabsIn(id) {
    return this.tabs.filter(tab => !tab.pinned && this.workspaceOf(tab) === id);
  }

  handleEvent(event) {
    switch (event.type) {
      case "TabOpen":
        // A restored tab gets its saved workspace right after this, see SSTabRestoring
        this.assign(event.target, this.active);
        break;
      case "TabUnpinned":
        this.assign(event.target, this.active);
        break;
      case "TabSelect":
        if (!this.#restoring) {
          this.sync();
        }
        break;
      case "SSTabRestoring":
        if (!this.#restoring && !event.target.selected) {
          this.#place(event.target);
        }
        break;
      case "SSWindowStateBusy":
        this.#restoring = true;
        break;
      case "SSWindowStateReady":
        this.#restoring = false;
        this.active = Workspaces.known(SessionStore.getCustomWindowValue(this.win, KEY));
        this.sync();
        break;
      case "keydown":
        this.#onKey(event);
        break;
    }
  }

  // Ctrl+Shift+1 to 9. The physical key is used, so it works with every keyboard layout.
  #onKey(event) {
    const digit = /^Digit([1-9])$/.exec(event.code);
    if (!digit || !event.ctrlKey || !event.shiftKey || event.altKey || event.metaKey) {
      return;
    }
    const workspace = Workspaces.list()[Number(digit[1]) - 1];
    if (workspace) {
      event.preventDefault();
      event.stopPropagation();
      this.switchTo(workspace.id);
    }
  }

  // Shows the tabs of the active workspace and hides the rest. The selected tab always wins: if it
  // belongs elsewhere (address bar "switch to tab", an extension), its workspace becomes active.
  sync() {
    const selected = this.gBrowser.selectedTab;
    if (!selected.pinned && this.workspaceOf(selected) !== this.active) {
      this.#setActive(this.workspaceOf(selected));
    }
    if (!selected.pinned) {
      this.#lastTab.set(this.active, selected);
    }
    this.tabs.forEach(tab => this.#place(tab));
    WorkspaceMenus.update(this.win, Workspaces.list(), this.active);
  }

  #place(tab) {
    if (tab.pinned || this.workspaceOf(tab) === this.active) {
      this.#show(tab);
    } else {
      this.gBrowser.hideTab(tab, HIDDEN_BY);
    }
  }

  // Tabs that an extension hid stay hidden
  #show(tab) {
    if (tab.hidden && [HIDDEN_BY, ""].includes(SessionStore.getCustomTabValue(tab, "hiddenBy"))) {
      this.gBrowser.showTab(tab);
    }
  }

  #setActive(id) {
    this.active = id;
    SessionStore.setCustomWindowValue(this.win, KEY, id);
  }

  switchTo(id) {
    if (id === this.active || Workspaces.known(id) !== id) {
      return;
    }
    const order = Workspaces.list().map(workspace => workspace.id);
    const forward = order.indexOf(id) > order.indexOf(this.active);
    this.gBrowser.clearMultiSelectedTabs();
    this.#setActive(id);
    const own = this.tabsIn(id);
    own.forEach(tab => this.#show(tab));
    const last = this.#lastTab.get(id);
    const target = own.includes(last) ? last : own.at(-1);
    // An empty workspace gets a new tab first, so there is always one visible tab to select
    this.gBrowser.selectedTab = target ?? this.gBrowser.addTrustedTab(this.win.BROWSER_NEW_TAB_URL);
    this.sync();
    WorkspaceMenus.slide(this.win, forward);
  }

  // Called right before a tab leaves for another window
  keepOpenWithout(leaving) {
    const stays = tab => tab !== leaving && !tab.hidden;
    if (!this.tabs.some(stays) && this.tabs.some(tab => tab.hidden)) {
      this.gBrowser.addTrustedTab(this.win.BROWSER_NEW_TAB_URL);
    }
  }

  // Called right after a tab arrived from another window
  adopt(tab) {
    if (!tab.pinned) {
      this.assign(tab, this.active);
    }
    this.sync();
  }

  moveTabs(tabs, id) {
    // The two halves of a split view are hidden and shown together, so they move together
    const whole = new Set(tabs.flatMap(tab => (tab.splitview ? Array.from(tab.splitview.tabs) : [tab])));
    const moving = [...whole].filter(tab => !tab.pinned && !tab.closing);
    if (!moving.length || Workspaces.known(id) !== id) {
      return;
    }
    moving.forEach(tab => this.assign(tab, id));
    // Out of their tab group: deleting that group would also close them in the other workspace
    for (const tab of moving.filter(entry => entry.group)) {
      if (tab.splitview) {
        this.gBrowser.ungroupSplitView(tab.splitview);
      } else {
        this.gBrowser.ungroupTab(tab);
      }
    }
    if (moving.includes(this.gBrowser.selectedTab)) {
      // Stay in this workspace: pick another tab here, or open one if none is left
      const stay = this.tabsIn(this.active).at(-1);
      this.gBrowser.clearMultiSelectedTabs();
      this.gBrowser.selectedTab = stay ?? this.gBrowser.addTrustedTab(this.win.BROWSER_NEW_TAB_URL);
    }
    this.sync();
  }

  // Before a workspace is removed, its tabs move to another one
  release(id, heir) {
    this.tabsIn(id).forEach(tab => this.assign(tab, heir));
    if (this.active === id) {
      this.#setActive(heir);
    }
  }

  stop() {
    TAB_EVENTS.forEach(name => this.gBrowser.tabContainer.removeEventListener(name, this));
    this.win.removeEventListener("SSWindowStateBusy", this);
    this.win.removeEventListener("SSWindowStateReady", this);
    this.win.removeEventListener("keydown", this, true);
    this.tabs.forEach(tab => this.#show(tab));
    WorkspaceMenus.remove(this.win);
  }
}

function newId() {
  return Services.uuid.generateUUID().toString().slice(1, 9);
}

function save(list) {
  Services.prefs.setStringPref(LIST, JSON.stringify(list));
  Workspaces.protectHiddenTabs();
  Workspaces.windows.forEach(entry => entry.sync());
}

export const Workspaces = {
  windows: new Map(),
  plain: new WeakSet(),

  list() {
    try {
      const saved = JSON.parse(Services.prefs.getStringPref(LIST, "[]"));
      const good = saved.filter(w => typeof w?.id === "string" && typeof w?.name === "string").slice(0, MAX);
      if (good.length) {
        return good;
      }
    } catch (error) {
      console.error("EmberTurtle: saved workspaces are not readable", error);
    }
    return [{ id: "main", name: "Main" }];
  },

  // Tabs with a missing or deleted workspace belong to the first one, so no tab can get lost
  known(id) {
    const list = this.list();
    return list.some(workspace => workspace.id === id) ? id : list[0].id;
  },

  // Firefox does not count hidden tabs: closing the last visible tab would close the window and drop
  // the tabs of all other workspaces. While there are several, a new tab opens instead.
  protectHiddenTabs() {
    const several = Settings.featureOn("workspaces") && this.list().length > 1;
    Services.prefs.unlockPref(LAST_TAB);
    Services.prefs.getDefaultBranch("").setBoolPref(LAST_TAB, !several);
    if (several) {
      Services.prefs.lockPref(LAST_TAB);
    }
  },

  add(name) {
    const list = this.list();
    const clean = String(name ?? "").trim().slice(0, 30);
    if (!clean || list.length >= MAX) {
      return null;
    }
    const workspace = { id: newId(), name: clean };
    save([...list, workspace]);
    // Workspaces are only useful if their tabs come back after a restart. This is the setting
    // "Open previous windows and tabs". It is switched on once, and the user can switch it off again.
    if (list.length === 1 && Services.prefs.getIntPref("browser.startup.page", 1) === 1) {
      Services.prefs.setIntPref("browser.startup.page", 3);
    }
    return workspace.id;
  },

  rename(id, name) {
    const clean = String(name ?? "").trim().slice(0, 30);
    if (clean) {
      save(this.list().map(w => (w.id === id ? { ...w, name: clean } : w)));
    }
  },

  remove(id) {
    const list = this.list();
    const index = list.findIndex(workspace => workspace.id === id);
    if (index < 0 || list.length < 2) {
      return;
    }
    const heir = list[index === 0 ? 1 : index - 1].id;
    this.windows.forEach(entry => entry.release(id, heir));
    save(list.filter(workspace => workspace.id !== id));
  },

  start() {
    TabGuards.install(this.windows);
    Services.obs.addObserver(win => this.addWindow(win), "browser-delayed-startup-finished");
    Services.obs.addObserver(win => this.windows.delete(win), "domwindowclosed");
    this.refresh();
  },

  addWindow(win) {
    const suitable = Settings.featureOn("workspaces") && win.gBrowser && win.toolbar.visible &&
      !PrivateBrowsingUtils.isWindowPrivate(win) && !win.closed && !this.windows.has(win);
    if (!suitable) {
      this.watchPlainWindow(win);
      return;
    }
    WorkspaceMenus.add(win, this);
    this.windows.set(win, new WindowWorkspaces(win));
  },

  // The lock from protectHiddenTabs counts for every window. Windows without workspaces have no hidden
  // tabs, so there (most of all in private windows) closing the last tab still closes the window.
  watchPlainWindow(win) {
    if (!win.gBrowser || this.windows.has(win) || this.plain.has(win)) {
      return;
    }
    this.plain.add(win);
    const reveal = () => !this.windows.has(win) && TabGuards.reveal(win, HIDDEN_BY);
    win.addEventListener("SSWindowStateReady", reveal);
    reveal();
    // Firefox opens the replacement tab first and announces the closed one right after, in one go
    let replacement = null;
    win.gBrowser.tabContainer.addEventListener("TabOpen", event => {
      replacement = event.target;
      win.setTimeout(() => (replacement = null), 0);
    });
    win.gBrowser.tabContainer.addEventListener("TabClose", event => {
      const others = Array.from(win.gBrowser.tabs).filter(tab => tab !== event.target && !tab.closing);
      if (others.every(tab => tab === replacement) && !event.detail?.adoptedBy && !this.windows.has(win) && Services.prefs.prefIsLocked(LAST_TAB)) {
        win.setTimeout(() => win.close(), 0);
      }
    });
  },

  refresh() {
    this.protectHiddenTabs();
    if (Settings.featureOn("workspaces")) {
      for (const win of Services.wm.getEnumerator("navigator:browser")) {
        if (win.gBrowserInit?.delayedStartupFinished) {
          this.addWindow(win);
        }
      }
    } else {
      this.windows.forEach(entry => entry.stop());
      this.windows.clear();
    }
  },
};
