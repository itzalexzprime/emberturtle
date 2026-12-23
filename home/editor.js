/* The theme editor: up to 5 colors, applied to the whole browser while you pick. */
(function () {
  "use strict";
  var SHARE = "https://itzalexzprime.github.io/emberturtle/theme.html#";
  var FIRST = "d60-e8742a-b8501a";
  var colors = document.getElementById("colors"), mode = document.getElementById("mode"), strength = document.getElementById("strength");
  var note = document.getElementById("themeNote"), pasteInput = document.getElementById("pasteInput");
  var theme = EmberPalette.parse(Store.get().colors) || EmberPalette.parse(FIRST), timer = null;

  function code() { return EmberPalette.format(theme); }
  // Picking a color sends many small steps: apply the last one shortly after
  // "focus" names the control to return to after the buttons are drawn again
  function change(next, redraw, focus) {
    theme = Object.assign({}, theme, next);
    note.textContent = "";
    if (redraw) render();
    if (focus) { var target = document.querySelector(focus); if (target) target.focus(); }
    clearTimeout(timer);
    timer = setTimeout(function () { timer = null; Store.set("colors", code()); }, 120);
  }
  function button(text, className) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.textContent = text;
    return b;
  }
  function colorField(value, index) {
    var wrap = document.createElement("span"), input = document.createElement("input");
    wrap.className = "color";
    input.type = "color";
    input.value = value;
    input.setAttribute("aria-label", "Color " + (index + 1));
    input.addEventListener("input", function () { change({ colors: theme.colors.map(function (c, i) { return i === index ? input.value : c; }) }, false); });
    wrap.appendChild(input);
    if (theme.colors.length > 1) {
      var close = button("", "remove");
      close.setAttribute("aria-label", "Remove color " + (index + 1));
      close.title = "Remove";
      close.innerHTML = '<svg viewBox="0 0 10 10" width="8" height="8" aria-hidden="true"><path d="M1 1l8 8M9 1l-8 8" stroke="currentColor" stroke-width="1.5"/></svg>';
      close.addEventListener("click", function () { change({ colors: theme.colors.filter(function (_, i) { return i !== index; }) }, true, "#colors .color:nth-child(" + Math.max(1, index) + ") input"); });
      wrap.appendChild(close);
    }
    return wrap;
  }
  function fromHue(h, s, l) {
    var f = function (n) { var k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); };
    return "#" + f(0) + f(8) + f(4);
  }
  function surprise() {
    var hue = Math.random() * 360, step = 25 + Math.random() * 50, count = 2 + Math.floor(Math.random() * 4), list = [];
    for (var i = 0; i < count; i++) list.push(fromHue((hue + i * step) % 360, 0.55 + Math.random() * 0.35, 0.42 + Math.random() * 0.22));
    change({ colors: list, strength: 40 + Math.floor(Math.random() * 11) * 5 }, true);
  }
  function render() {
    colors.replaceChildren.apply(colors, theme.colors.map(colorField));
    if (theme.colors.length < 5) {
      var add = button("+", "addColor");
      add.setAttribute("aria-label", "Add a color");
      add.title = "Add a color";
      add.addEventListener("click", function () { change({ colors: theme.colors.concat([theme.colors[theme.colors.length - 1]]) }, true, "#colors .color:nth-child(" + (theme.colors.length + 1) + ") input"); });
      colors.appendChild(add);
    }
    mode.replaceChildren.apply(mode, [["Dark", true], ["Light", false]].map(function (m) {
      var b = button(m[0], "opt");
      b.setAttribute("aria-pressed", String(theme.dark === m[1]));
      b.addEventListener("click", function () { change({ dark: m[1] }, true, "#mode [aria-pressed=true]"); });
      return b;
    }));
    strength.value = theme.strength;
  }

  strength.addEventListener("input", function () { change({ strength: Number(strength.value) }, false); });
  document.getElementById("surprise").addEventListener("click", surprise);
  document.getElementById("share").addEventListener("click", function () {
    var link = SHARE + code();
    navigator.clipboard.writeText(link).then(function () { note.textContent = "Link copied"; }, function () {
      pasteInput.value = link;
      pasteInput.select();
      note.textContent = "Copy the link from the field above";
    });
  });
  document.getElementById("paste").addEventListener("submit", function (e) {
    e.preventDefault();
    var found = EmberPalette.fromText(pasteInput.value);
    if (!found) { note.textContent = "That is not an EmberTurtle theme link"; return; }
    theme = EmberPalette.parse(found);
    render();
    Store.set("colors", found);
    pasteInput.value = "";
    note.textContent = "Theme applied";
  });
  Store.onChange(function (state) {
    var saved = EmberPalette.parse(state.colors);
    if (timer || !saved || state.colors === code()) return;
    theme = saved;
    render();
  });
  render();
  Store.connect();
})();
