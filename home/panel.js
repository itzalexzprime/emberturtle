/* The Customize panel: look, features and updates. The theme editor is in editor.js. */
(function () {
  "use strict";
  var RELEASES = "https://github.com/itzalexzprime/emberturtle/releases/latest";
  var root = document.documentElement, panel = document.getElementById("panel"), opener = document.getElementById("customize");
  var form = document.querySelector("form.search"), box = form.querySelector("input");
  var ENGINES = { duckduckgo: { name: "DuckDuckGo", action: "https://duckduckgo.com/" }, google: { name: "Google", action: "https://www.google.com/search" } };
  var LOOK = [
    ["theme", "Theme", [["ember", "Ember", "#e8742a"], ["oled", "OLED black", "#000000"], ["grey", "Grey", "#46474d"], ["blue", "Blue", "#4c9bff"], ["custom", "My theme", null]]],
    ["accent", "Accent", [["auto", "Auto", null], ["ember", "Ember", "#e8742a"], ["amber", "Amber", "#f2a65a"], ["green", "Green", "#3fb27f"], ["blue", "Blue", "#4c9bff"], ["pink", "Pink", "#e5619a"], ["white", "White", "#f2f2f2"]]],
    ["search", "Start page search", [["duckduckgo", "DuckDuckGo", null], ["google", "Google", null]], "For the address bar: Settings, Search"],
    ["tabs", "Tabs", [["vertical", "Vertical", null], ["horizontal", "Horizontal", null]]],
    ["density", "Density", [["compact", "Compact", null], ["normal", "Normal", null]]],
    ["bookmarks", "Bookmarks bar", [["hide", "Hidden", null], ["show", "Shown", null]]]
  ];
  var FEATURES = [
    ["clock", "Clock", "Time and date on the start page"],
    ["clock24", "24-hour clock", "14:32 instead of 2:32 PM"],
    ["turtle", "Turtle", "Lives on the search box. Its shell grows as trackers get blocked"],
    ["animations", "Animations", "In the browser and on this page"],
    ["icons", "Site icons on pins", "Uses icons saved when you visited the site"],
    ["newtab", "Start page on new tabs", "Off shows a plain page"],
    ["workspaces", "Workspaces", "Separate sets of tabs. The button is next to the address bar"]
  ];

  function node(tag, className, text) {
    var n = document.createElement(tag);
    if (tag === "button") n.type = "button";
    if (className) n.className = className;
    if (text) n.textContent = text;
    return n;
  }
  function option(name, choice) {
    var b = node("button", "opt");
    b.dataset.name = name;
    b.dataset.value = choice[0];
    if (choice[2]) { var s = node("span", "swatch"); s.style.background = choice[2]; b.appendChild(s); }
    if (name === "accent" && choice[2]) { b.classList.add("dot"); b.title = choice[1]; b.setAttribute("aria-label", choice[1]); }
    else b.appendChild(document.createTextNode(choice[1]));
    b.addEventListener("click", function () {
      if (choice[0] === "custom" && !Store.get().colors) openTab("themes");
      else Store.set(name, choice[0]);
    });
    return b;
  }
  LOOK.forEach(function (g) {
    var group = node("div", "group"), row = node("div", "row");
    group.appendChild(node("div", "label", g[1]));
    g[2].forEach(function (choice) { row.appendChild(option(g[0], choice)); });
    group.appendChild(row);
    if (g[3]) group.appendChild(node("div", "note", g[3]));
    document.getElementById("page-look").appendChild(group);
  });
  FEATURES.forEach(function (f) {
    var row = node("button", "feature"), words = node("span", "words");
    row.setAttribute("role", "switch");
    row.dataset.feature = f[0];
    words.appendChild(node("span", "title", f[1]));
    words.appendChild(node("span", "note", f[2]));
    row.appendChild(words);
    row.appendChild(node("span", "knob"));
    row.addEventListener("click", function () { Store.set("feature." + f[0], Store.get().features[f[0]] ? "off" : "on"); });
    document.getElementById("features").appendChild(row);
  });

  function openTab(name) {
    ["look", "themes", "features"].forEach(function (t) {
      document.getElementById("page-" + t).hidden = t !== name;
      var tab = document.getElementById("tab-" + t);
      tab.setAttribute("aria-selected", String(t === name));
      tab.tabIndex = t === name ? 0 : -1;
    });
  }
  function toggle(open) { panel.hidden = !open; opener.setAttribute("aria-expanded", String(open)); }
  opener.addEventListener("click", function () { toggle(panel.hidden); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { toggle(false); opener.focus(); } });
  document.querySelector(".tabs").addEventListener("click", function (e) { var t = e.target.closest("[role=tab]"); if (t) openTab(t.id.slice(4)); });
  document.querySelector(".tabs").addEventListener("keydown", function (e) {
    var step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0, all = Array.from(this.children);
    if (!step) return;
    var next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length];
    openTab(next.id.slice(4));
    next.focus();
  });
  var start = /[#&]panel=(look|themes|features)/.exec(location.hash);
  openTab(start ? start[1] : "look");
  toggle(!!start);

  var updateNote = document.getElementById("updateNote"), updateButton = document.getElementById("update");
  updateButton.addEventListener("click", function () {
    updateButton.disabled = true;
    updateNote.textContent = "Asking GitHub";
    Store.ask("update").then(function (r) {
      updateButton.disabled = false;
      if (r && r.status === "wait") { updateNote.textContent = "Just checked. Try again in a few seconds"; return; }
      if (!r || r.status === "failed") { updateNote.textContent = "GitHub could not be reached. Check your connection and try again"; return; }
      if (r.status === "current") { updateNote.textContent = "You have the newest version"; return; }
      updateNote.textContent = "EmberTurtle " + r.latest + " is out. ";
      var link = node("a", "", "Open the download page");
      link.href = RELEASES;
      updateNote.appendChild(link);
    });
  });

  // The theme on this page: the presets are in style.css, a custom one sets its colors here
  function paintTheme(state) {
    var chosen = LOOK[1][2].find(function (c) { return c[0] === state.accent; });
    var custom = state.theme === "custom" && EmberPalette.build(state.colors, chosen && chosen[2] || undefined);
    root.dataset.theme = custom ? "custom" : state.theme === "custom" ? "ember" : state.theme;
    root.dataset.accent = state.accent;
    var values = custom ? { base: custom.base, surface: custom.surface, raised: custom.raised, border: custom.border, text: custom.text,
      muted: custom.muted, accent: custom.accent, "on-accent": custom.onAccent, gradient: custom.gradient } : {};
    ["base", "surface", "raised", "border", "text", "muted", "accent", "on-accent", "gradient"].forEach(function (n) {
      if (values[n]) root.style.setProperty("--" + n, values[n]);
      else root.style.removeProperty("--" + n);
    });
    root.style.colorScheme = custom && !custom.dark ? "light" : "dark";
  }
  Store.onChange(function (state) {
    paintTheme(state);
    root.classList.toggle("still", !state.features.animations);
    var engine = ENGINES[state.search] || ENGINES.duckduckgo;
    form.action = engine.action;
    box.placeholder = "Search " + engine.name;
    box.setAttribute("aria-label", "Search " + engine.name);
    document.querySelectorAll("#page-look .opt").forEach(function (b) { b.setAttribute("aria-pressed", String(state[b.dataset.name] === b.dataset.value)); });
    document.querySelectorAll(".feature").forEach(function (b) { b.setAttribute("aria-checked", String(!!state.features[b.dataset.feature])); });
    document.getElementById("version").textContent = state.version ? "EmberTurtle " + state.version : "EmberTurtle";
  });
})();
