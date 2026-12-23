// The visible part of workspaces: the toolbar button with its menu, and "Move to workspace" on tabs.
const BUTTON = "emberturtle-workspaces";
const MOVE = "emberturtle-move-tab";

function element(doc, tag, attributes = {}, onCommand = null) {
  const node = doc.createXULElement(tag);
  Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
  if (onCommand) {
    node.addEventListener("command", event => {
      event.stopPropagation();
      onCommand(event);
    });
  }
  return node;
}

function askName(win, title, current) {
  const answer = { value: current };
  return Services.prompt.prompt(win, title, "Name", answer, null, {}) ? answer.value : null;
}

function fillSwitcher(popup, win, workspaces) {
  const doc = win.document;
  const here = workspaces.windows.get(win);
  if (!here) {
    return;
  }
  const list = workspaces.list();
  const active = list.find(workspace => workspace.id === here.active) ?? list[0];
  const entries = list.map((workspace, i) => {
    const count = here.tabsIn(workspace.id).length;
    const item = element(doc, "menuitem", {
      type: "radio", label: `${workspace.name} (${count})`, acceltext: `Ctrl+Shift+${i + 1}`,
    }, () => here.switchTo(workspace.id));
    item.toggleAttribute("checked", workspace.id === active.id);
    return item;
  });
  const create = element(doc, "menuitem", { label: "New workspace…" }, () => {
    const id = workspaces.add(askName(win, "New workspace", ""));
    if (id) {
      here.switchTo(id);
    }
  });
  create.toggleAttribute("disabled", list.length >= 9);
  const rename = element(doc, "menuitem", { label: `Rename “${active.name}”…` }, () =>
    workspaces.rename(active.id, askName(win, "Rename workspace", active.name)));
  const remove = element(doc, "menuitem", { label: `Remove “${active.name}” and keep its tabs` }, () =>
    workspaces.remove(active.id));
  remove.toggleAttribute("disabled", list.length < 2);
  popup.replaceChildren(...entries, element(doc, "menuseparator"), create, rename, remove);
}

function fillMove(popup, win, workspaces) {
  const here = workspaces.windows.get(win);
  const context = win.TabContextMenu;
  const others = here ? workspaces.list().filter(w => w.id !== here.active) : [];
  popup.replaceChildren(...others.map(workspace =>
    element(win.document, "menuitem", { label: workspace.name }, () => {
      const tab = context.contextTab;
      here.moveTabs(tab.multiselected ? [...win.gBrowser.selectedTabs] : [tab], workspace.id);
    })));
}

export const WorkspaceMenus = {
  add(win, workspaces) {
    const doc = win.document;
    this.remove(win);
    const button = element(doc, "toolbarbutton", {
      id: BUTTON, class: "toolbarbutton-1 chromeclass-toolbar-additional", type: "menu", tooltiptext: "Workspaces",
      skipintoolbarset: "true",
    });
    const popup = element(doc, "menupopup", { position: "bottomleft topleft" });
    popup.addEventListener("popupshowing", () => fillSwitcher(popup, win, workspaces));
    button.append(popup);
    // Right before the address bar, next to back, forward and reload
    const urlbar = doc.getElementById("urlbar-container");
    urlbar.before(button);

    const tabMenu = doc.getElementById("tabContextMenu");
    const move = element(doc, "menu", { id: MOVE, label: "Move to workspace" });
    const movePopup = element(doc, "menupopup");
    movePopup.addEventListener("popupshowing", event => {
      event.stopPropagation();
      fillMove(movePopup, win, workspaces);
    });
    move.append(movePopup);
    doc.getElementById("context_moveTabOptions").after(move);
    move.syncState = event => {
      if (event.target === tabMenu) {
        move.hidden = workspaces.list().length < 2 || !!win.TabContextMenu.contextTab?.pinned;
      }
    };
    tabMenu.addEventListener("popupshowing", move.syncState);
  },

  update(win, list, active) {
    const button = win.document.getElementById(BUTTON);
    const name = list.find(workspace => workspace.id === active)?.name ?? "";
    button?.setAttribute("label", name);
    button?.setAttribute("tooltiptext", `Workspace: ${name}`);
  },

  // Lets the stylesheet slide the tabs in from the side the workspace is on
  slide(win, forward) {
    const strip = win.gBrowser.tabContainer;
    strip.setAttribute("emberturtle-slide", forward ? "next" : "previous");
    win.setTimeout(() => strip.removeAttribute("emberturtle-slide"), 260);
  },

  remove(win) {
    const doc = win.document;
    const move = doc.getElementById(MOVE);
    if (move) {
      doc.getElementById("tabContextMenu").removeEventListener("popupshowing", move.syncState);
    }
    [BUTTON, MOVE].forEach(id => doc.getElementById(id)?.remove());
  },
};
