/* Pinned sites: add, remove, and drag (or use the arrow keys) to reorder. */
(function () {
  "use strict";
  var MAX = 60;
  var box = document.getElementById("pins"), adder = document.getElementById("adder");
  var input = document.getElementById("adderInput"), message = document.getElementById("message");
  var icons = {}, dragged = null, painted = "";

  function node(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text) n.textContent = text;
    return n;
  }
  function moved(list, from, to) {
    var rest = list.filter(function (_, i) { return i !== from; });
    return rest.slice(0, to).concat([list[from]], rest.slice(to));
  }
  function reorder(from, to, focus) {
    var pins = Store.get().pins;
    if (from === to || to < 0 || to >= pins.length) return;
    Store.setPins(moved(pins, from, to));
    if (focus) box.querySelectorAll("a")[to].focus();
  }
  function remove(index) {
    var pin = Store.get().pins[index];
    Store.setPins(Store.get().pins.filter(function (_, i) { return i !== index; }));
    message.textContent = pin.name + " removed ";
    var undo = node("button", "link", "Undo");
    undo.type = "button";
    undo.addEventListener("click", function () {
      var pins = Store.get().pins;
      Store.setPins(pins.slice(0, index).concat([pin], pins.slice(index)));
      message.textContent = "";
    });
    message.appendChild(undo);
    undo.focus();
  }
  function tile(pin, index) {
    var item = node("div", "pin"), link = node("a"), face = node("span", "tile");
    item.setAttribute("role", "listitem");
    link.href = pin.url;
    link.title = pin.url;
    if (Store.get().features.icons && icons[pin.url]) {
      var image = node("img");
      image.src = icons[pin.url];
      image.alt = "";
      face.appendChild(image);
    } else face.textContent = pin.name.charAt(0).toUpperCase();
    link.appendChild(face);
    link.appendChild(node("span", "name", pin.name));
    var close = node("button", "remove");
    close.type = "button";
    close.title = "Remove";
    close.setAttribute("aria-label", "Remove " + pin.name);
    close.innerHTML = '<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M1 1l8 8M9 1l-8 8" stroke="currentColor" stroke-width="1.5"/></svg>';
    close.addEventListener("click", function () { remove(index); });
    item.appendChild(link);
    item.appendChild(close);

    link.addEventListener("keydown", function (e) {
      if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      e.preventDefault();
      reorder(index, index + (e.key === "ArrowLeft" ? -1 : 1), true);
    });
    link.addEventListener("dragstart", function (e) { dragged = index; e.dataTransfer.effectAllowed = "move"; item.classList.add("dragging"); });
    link.addEventListener("dragend", function () { dragged = null; item.classList.remove("dragging"); });
    item.addEventListener("dragover", function (e) { if (dragged !== null) { e.preventDefault(); item.classList.toggle("target", dragged !== index); } });
    item.addEventListener("dragleave", function () { item.classList.remove("target"); });
    item.addEventListener("drop", function (e) { if (dragged === null) return; e.preventDefault(); reorder(dragged, index, false); });
    return item;
  }
  function render(state) {
    var signature = JSON.stringify([state.pins, state.features.icons, Object.keys(icons)]);
    if (signature === painted) return;
    painted = signature;
    box.replaceChildren.apply(box, state.pins.map(tile));
    if (state.pins.length < MAX) {
      var add = node("button", "add");
      add.type = "button";
      add.appendChild(node("span", "tile", "+"));
      add.appendChild(node("span", "name", "Add site"));
      add.addEventListener("click", function () { adder.hidden = !adder.hidden; if (!adder.hidden) input.focus(); });
      box.appendChild(add);
    }
    var missing = state.features.icons && state.pins.map(function (p) { return p.url; }).filter(function (u) { return !(u in icons); });
    if (missing && missing.length) Store.ask("icons", missing).then(function (found) {
      missing.forEach(function (u) { icons[u] = (found && found[u]) || ""; });
      render(Store.get());
    });
  }

  adder.addEventListener("submit", function (e) {
    e.preventDefault();
    var raw = input.value.trim(), url;
    message.textContent = "";
    if (!raw) { message.textContent = "Enter a site address"; return; }
    try { url = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : "https://" + raw); } catch (x) { message.textContent = "That address isn't valid. Try example.com"; return; }
    if (url.protocol !== "https:" && url.protocol !== "http:") { message.textContent = "Only http and https sites can be pinned"; return; }
    Store.setPins(Store.get().pins.concat([{ name: url.hostname.replace(/^www\./, ""), url: url.href }]));
    input.value = "";
    adder.hidden = true;
  });
  Store.onChange(render);
})();
