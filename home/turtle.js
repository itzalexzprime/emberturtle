/* The turtle lives on top of the search box. It blinks, takes walks, sleeps at night, hides in its shell
   when clicked, and its shell grows with the number of trackers the browser has blocked. */
(function () {
  "use strict";
  var CELL = 8, COLORS = { K: "#6b3414", O: "#e8742a", H: "#f2a65a", D: "#b8501a", S: "#c99a62", E: "#1a0d05" };
  var DOME = ["....KKKKKKKK..", "..KKOOHHHHOOKK", ".KOOHHDOODHHOK", "KOOHDOOHHOODOK"];
  var RINGS = ["KOOODDOOODDOOK", "KHOOODDOOODDOK"];
  var RIM = ["KODDOOODDOOODK", "KOOOOOOOOOOOOK", ".KKKKKKKKKKKK."];
  var HEAD = ["SSS", "SES", "SSS", "SS."];
  var LEG = ["KSSK", "KSSK", "KKKK"];
  var GROWTH = [0, 500, 5000, 25000, 100000];

  var walker = document.getElementById("walker"), button = document.getElementById("turtle"), stage = document.getElementById("stage");
  var x = null, facing = 1, busy = false, awakeUntil = 0, timers = [], running = false, stageNumber = -1;
  var calm = matchMedia("(prefers-reduced-motion: reduce)");

  function cells(rows, dx, dy) {
    return rows.map(function (row, y) {
      return row.split("").map(function (c, i) {
        return COLORS[c] ? '<rect x="' + (i + dx) + '" y="' + (y + dy) + '" width="1" height="1" fill="' + COLORS[c] + '"/>' : "";
      }).join("");
    }).join("");
  }
  function growthOf(blocked) {
    return GROWTH.filter(function (n) { return blocked >= n; }).length - 1;
  }
  function draw(level) {
    var extra = [];
    for (var i = 0; i < level; i++) extra.push(RINGS[i % 2]);
    var shell = DOME.concat(extra, RIM), height = shell.length + 3, top = shell.length - 4;
    // Head and legs come first, so they can slide behind the shell
    button.innerHTML = '<svg viewBox="0 0 18 ' + height + '" width="' + 18 * CELL + '" height="' + height * CELL + '" shape-rendering="crispEdges" aria-hidden="true">' +
      '<g class="leg a">' + cells(LEG, 2, shell.length - 1) + '</g><g class="leg b">' + cells(LEG, 9, shell.length - 1) + "</g>" +
      '<g class="head">' + cells(HEAD, 14, top) + '<rect class="lid" x="15" y="' + (top + 1) + '" width="1" height="1" fill="' + COLORS.S + '"/>' +
      '<path class="shut" d="M14.5 ' + (top + 1.6) + 'h1.5v.4h-1.5z" fill="' + COLORS.E + '"/></g>' +
      '<g class="shell">' + cells(shell, 0, 0) + "</g></svg>" +
      '<svg class="zzz" viewBox="0 0 4 4" width="16" height="16" aria-hidden="true"><path d="M0 0h4v1h-1v1h-1v1h2v1h-4v-1h1v-1h1v-1h-2z"/></svg>';
  }
  function describe(blocked, level) {
    var next = GROWTH[level + 1], count = blocked.toLocaleString("en-US");
    button.title = count + " trackers blocked by EmberTurtle itself." + (next ? " The shell grows at " + next.toLocaleString("en-US") + "." : " The shell is fully grown.");
  }

  function later(f, ms) { timers.push(setTimeout(f, ms)); }
  function asleep() { var h = new Date().getHours(); return (h >= 23 || h < 6) && Date.now() > awakeUntil; }
  function room() { return Math.max(0, stage.clientWidth - 18 * CELL); }
  function place(value) { x = Math.min(Math.max(0, value), room()); walker.style.transform = "translateX(" + x + "px)"; }

  function blink() {
    if (!busy) { button.classList.add("blink"); setTimeout(function () { button.classList.remove("blink"); }, 140); }
    later(blink, 2500 + Math.random() * 4500);
  }
  function walk() {
    var target = Math.random() * room(), distance = Math.abs(target - x);
    if (busy || asleep() || distance < 60) return later(walk, 4000);
    facing = target > x ? 1 : -1;
    button.style.setProperty("--facing", facing);
    button.classList.add("walking");
    busy = true;
    var from = x, move = walker.animate([{ transform: "translateX(" + from + "px)" }, { transform: "translateX(" + target + "px)" }], { duration: distance / 34 * 1000 });
    move.onfinish = function () { place(target); };
    move.oncancel = function () { place(from + (target - from) * 0.5); };
    move.finished.catch(function () {}).then(function () { button.classList.remove("walking"); busy = false; });
    later(walk, distance / 34 * 1000 + 6000 + Math.random() * 12000);
  }
  function mood() {
    button.classList.toggle("asleep", asleep());
    later(mood, 30000);
  }
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    walker.getAnimations().forEach(function (a) { a.cancel(); });
    running = false;
  }
  function start() {
    if (running) return;
    running = true;
    mood();
    later(blink, 1500);
    later(walk, 3000);
  }
  function refresh() {
    var features = Store.get().features;
    walker.hidden = !features.turtle;
    var alive = features.turtle && features.animations && !calm.matches && !document.hidden;
    if (alive) start(); else stop();
    if (!alive) button.classList.remove("asleep");
  }

  button.addEventListener("click", function () {
    if (button.classList.contains("tucked")) return;
    awakeUntil = Date.now() + 60000;
    button.classList.remove("asleep");
    walker.getAnimations().forEach(function (a) { a.pause(); });
    button.classList.add("tucked");
    setTimeout(function () {
      button.classList.remove("tucked");
      walker.getAnimations().forEach(function (a) { a.play(); });
    }, 1500);
  });
  document.addEventListener("visibilitychange", refresh);
  calm.addEventListener("change", refresh);
  window.addEventListener("resize", function () { place(x); });

  Store.onChange(function (state) {
    var level = growthOf(state.blocked);
    if (level !== stageNumber) { stageNumber = level; draw(level); }
    describe(state.blocked, level);
    if (x === null) place(room() / 2);
    refresh();
  });
})();
