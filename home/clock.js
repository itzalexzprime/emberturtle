/* A clock drawn from the same kind of pixels as the turtle. */
(function () {
  "use strict";
  var DIGITS = {
    0: "01110100011001110101110011000101110", 1: "00100011000010000100001000010001110", 2: "01110100010000100110010001000011111",
    3: "01110100010000100110000011000101110", 4: "00010001100101010010111110001000010", 5: "11111100001111000001000011000101110",
    6: "01110100001000011110100011000101110", 7: "11111000010001000100010000100001000", 8: "01110100011000101110100011000101110",
    9: "01110100011000101111000010000101110"
  };
  var clock = document.getElementById("clock"), time = document.getElementById("time"), date = document.getElementById("date");
  var shown = "", timer = null;

  function glyph(char) {
    if (char === ":") return '<svg class="colon" viewBox="0 0 1 7"><path d="M0 2h1v1h-1zM0 4h1v1h-1z"/></svg>';
    var path = DIGITS[char].split("").map(function (on, i) { return on === "1" ? "M" + (i % 5) + " " + Math.floor(i / 5) + "h1v1h-1z" : ""; }).join("");
    return '<svg class="digit" viewBox="0 0 5 7"><path d="' + path + '"/></svg>';
  }
  function draw() {
    var now = new Date(), hours = now.getHours(), full = Store.get().features.clock24;
    var h = full ? String(hours).padStart(2, "0") : String(hours % 12 || 12);
    var text = h + ":" + String(now.getMinutes()).padStart(2, "0"), half = full ? "" : hours < 12 ? "AM" : "PM";
    if (text + half !== shown) {
      var before = shown;
      shown = text + half;
      time.innerHTML = text.split("").map(glyph).join("") + (half ? '<span class="half">' + half + "</span>" : "");
      time.setAttribute("aria-label", text + (half ? " " + half : ""));
      // Only digits that changed drop in
      Array.prototype.forEach.call(time.children, function (node, i) {
        if (before && before.length === shown.length && before[i] !== shown[i]) node.classList.add("changed");
      });
      date.textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    }
  }
  function schedule() {
    clearTimeout(timer);
    if (document.hidden || !Store.get().features.clock) return;
    draw();
    timer = setTimeout(schedule, 60000 - Date.now() % 60000 + 20);
  }
  document.addEventListener("visibilitychange", schedule);
  Store.onChange(function (state) { clock.hidden = !state.features.clock; schedule(); });
})();
