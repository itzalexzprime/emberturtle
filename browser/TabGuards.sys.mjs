// Three places where Firefox forgets about hidden tabs. They are corrected once, for all windows,
// because a tab can move into a window that is only just opening.
const { SessionStore } = ChromeUtils.importESModule("moz-src:///browser/components/sessionstore/SessionStore.sys.mjs");
const { Tabbrowser } = ChromeUtils.importESModule("moz-src:///browser/components/tabbrowser/Tabbrowser.sys.mjs");

const sameSite = (a, b) => a.userContextId === b.userContextId &&
  a.linkedBrowser.currentURI.spec === b.linkedBrowser.currentURI.spec;

function wrap(name, make) {
  const original = Tabbrowser.prototype[name];
  if (typeof original !== "function") {
    throw new Error(`Tabbrowser.${name} is missing in this Firefox version`);
  }
  Tabbrowser.prototype[name] = make(original);
}

export const TabGuards = {
  // windows: the Map of windows that have workspaces
  install(windows) {
    // Moving the last visible tab to another window closes the old window, with all its hidden tabs.
    // Open a tab there first. The moved tab then belongs to the workspace it was dropped into.
    wrap("swapBrowsersAndCloseOther", original => function (ourTab, otherTab) {
      windows.get(otherTab.documentGlobal)?.keepOpenWithout(otherTab);
      const moved = original.call(this, ourTab, otherTab);
      if (moved) {
        windows.get(this.documentGlobal)?.adopt(ourTab);
      }
      return moved;
    });

    // "Close duplicate tabs" must not touch copies in other workspaces
    wrap("getDuplicateTabsToClose", original => function (tab) {
      const found = original.call(this, tab);
      return windows.has(this.documentGlobal) ? found.filter(other => !other.hidden) : found;
    });
    wrap("getAllDuplicateTabsToClose", original => function () {
      const found = original.call(this);
      if (!windows.has(this.documentGlobal)) {
        return found;
      }
      // Firefox may have kept only the copy in another workspace, so make sure one stays here too
      const kept = this.tabs.filter(tab => !tab.hidden && !found.includes(tab));
      return found.filter(tab => {
        if (tab.hidden) {
          return false;
        }
        const duplicate = kept.some(other => sameSite(other, tab));
        if (!duplicate) {
          kept.push(tab);
        }
        return duplicate;
      });
    });
  },

  // Workspaces can be switched off while a closed window still remembers hidden tabs. Show them all.
  reveal(win, hiddenBy) {
    for (const tab of Array.from(win.gBrowser.tabs)) {
      if (tab.hidden && SessionStore.getCustomTabValue(tab, "hiddenBy") === hiddenBy) {
        win.gBrowser.showTab(tab);
      }
    }
  },
};
