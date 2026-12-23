/* The page's link to the browser, plus a local copy of the settings so the page paints right away. */
var Store = (function () {
  "use strict";
  var CACHE = "emberturtle.state";
  var FEATURES = { clock: true, clock24: true, turtle: true, animations: true, icons: true, newtab: true, workspaces: true };
  var DEFAULTS = { theme: "ember", accent: "auto", colors: "", search: "duckduckgo", tabs: "vertical", density: "compact",
    bookmarks: "hide", features: FEATURES, pins: [], version: "", blocked: 0 };
  var listeners = [], waiting = {}, nextId = 1;

  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function readJson(key) { try { return JSON.parse(read(key)); } catch (e) { return null; } }
  function merge(old, fresh) {
    return Object.assign({}, old, fresh, { features: Object.assign({}, old.features, fresh.features) });
  }
  // What 1.0 kept in this page's own storage
  function fromOldVersion() {
    var old = {}, pins = readJson("emberturtle.pins");
    ["theme", "accent", "search"].forEach(function (k) { var v = read("emberturtle." + k); if (v) old[k] = v; });
    if (Array.isArray(pins)) old.pins = pins;
    return old;
  }
  var state = merge(merge(DEFAULTS, fromOldVersion()), readJson(CACHE) || {});

  function ask(type, value) {
    return new Promise(function (resolve) {
      var id = nextId++;
      waiting[id] = resolve;
      window.dispatchEvent(new CustomEvent("EmberTurtle:Request", { detail: JSON.stringify({ id: id, type: type, value: value }) }));
    });
  }
  function update(fresh) {
    state = merge(state, fresh);
    try { localStorage.setItem(CACHE, JSON.stringify(state)); } catch (e) { /* private window: nothing to remember */ }
    listeners.forEach(function (f) { f(state); });
  }
  // null means the browser has nothing saved yet, so what this page knows stays
  function withoutEmpty(fresh) {
    var copy = Object.assign({}, fresh);
    if (copy.pins === null) delete copy.pins;
    if (!copy.search) delete copy.search;
    return copy;
  }

  window.addEventListener("EmberTurtle:Reply", function (e) {
    var reply = JSON.parse(e.detail), done = waiting[reply.id];
    delete waiting[reply.id];
    if (done) done(reply.result);
  });
  window.addEventListener("EmberTurtle:Changed", function (e) { update(withoutEmpty(JSON.parse(e.detail))); });

  return {
    get: function () { return state; },
    ask: ask,
    onChange: function (f) { listeners.push(f); f(state); },
    set: function (name, value) {
      var change = {};
      if (name.indexOf("feature.") === 0) { change.features = {}; change.features[name.slice(8)] = value === "on"; }
      else if (name === "colors") change = { colors: value, theme: "custom" };
      else change[name] = value;
      update(change);
      return ask("set", { name: name, value: value });
    },
    setPins: function (pins) { update({ pins: pins }); return ask("pins", pins); },
    // Call once, when every part of the page listens
    connect: function () {
      return ask("state").then(function (fresh) {
        if (!fresh) return;
        if (fresh.pins === null && state.pins.length) ask("pins", state.pins);
        if (!fresh.search && state.search !== DEFAULTS.search) ask("set", { name: "search", value: state.search });
        update(withoutEmpty(fresh));
      });
    }
  };
})();
