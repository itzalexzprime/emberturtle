# Notices

EmberTurtle is an independent project. It is **not affiliated with or endorsed by Mozilla**.

## Firefox (Mozilla Public License 2.0)

EmberTurtle's browser engine and application files come from **Mozilla Firefox 162.0.2**
(BuildID `20261218144139`, source revision `b9752a64d66f3a56ba7c6ae2811da23650f41a50`),
licensed under the Mozilla Public License 2.0 (https://www.mozilla.org/MPL/2.0/).

The complete corresponding source code of that Firefox version:

- Source archive: https://archive.mozilla.org/pub/firefox/releases/162.0.2/source/firefox-162.0.2.source.tar.xz
- Revision: https://hg.mozilla.org/releases/mozilla-release/rev/b9752a64d66f3a56ba7c6ae2811da23650f41a50

EmberTurtle modifies files that are covered by the MPL: it rewrites names, logos and illustrations
and recolors styles inside `omni.ja`, edits one script (`preferences.js`) and one preference file,
and replaces the icon of the main executable. Every change is made by the scripts in this repository
(`tools/rebrand.ps1`, `tools/build.ps1` and `tools/src/IconPatcher.cs`), which are the source of
those modifications and are available under the same terms. EmberTurtle also removes several programs
(crash reporter, ping sender, updater, maintenance service, default-browser agent).

"Firefox" and the Firefox logos are trademarks of the Mozilla Foundation. EmberTurtle does not use them
as its own name or logo, and its artwork replaces Mozilla's.

## Extensions

uBlock Origin (GPL-3.0) and Privacy Badger (GPL-3.0) are **not bundled**. EmberTurtle asks the browser
to install them from addons.mozilla.org on first run.

## Search

The default search engine is DuckDuckGo. EmberTurtle has no affiliation with DuckDuckGo.