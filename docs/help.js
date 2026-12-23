/* "Learn more" links in the browser end with the name of a Firefox help article, such as help.html#tracking-protection.
   Offer that article, but let the reader decide whether to open Mozilla's site. */
(function () {
  "use strict";
  // Firefox's own link format: Mozilla turns these short names into the right article
  var ARTICLES = "https://support.mozilla.org/1/firefox/162.0.2/WINNT/en-US/";
  var GENERAL = ["preferences", "firefox-help", "firefox-osxkey"];
  function show() {
    var topic = /^#([a-z0-9][a-z0-9-]{1,80})$/i.exec(location.hash);
    var known = topic && GENERAL.indexOf(topic[1]) < 0;
    document.getElementById("topic").hidden = !known;
    if (known) document.getElementById("topicLink").href = ARTICLES + topic[1];
  }
  window.addEventListener("hashchange", show);
  show();
})();
