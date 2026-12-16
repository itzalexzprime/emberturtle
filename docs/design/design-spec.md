# EmberTurtle: design

Status: approved by the owner in conversation (2026-12-16). Next step: implementation plan.

## Intent

A fast, private browser built on Firefox, with no tracking and none of Firefox's bloat. It has its own warm-charcoal and ember-orange look, inspired by Zen and Firefox. The owner wants to use it daily and call it their own.

## Goals

- Own brand: **EmberTurtle**, with a pixel-art turtle mark.
- Zero tracking: no telemetry, studies, crash reports, sponsored content or accounts.
- Remove bloat: AI sidebar and chatbot, VPN and Relay promos, Pocket, shopping helpers, weather and stock widgets, Firefox Suggest, "new feature" popups.
- Preinstalled uBlock Origin and Privacy Badger. Strict tracker and fingerprint protection on by default.
- Switchable tab layout: **vertical** (default) or **horizontal**, in Settings.
- Own home page: big search box, pinned sites, tracker counter.
- Feels fast: lean defaults, light UI, no background services.

## Non-goals

- Rewriting Gecko in Rust. Gecko already uses Rust (Stylo, WebRender, parts of networking). A full rewrite is a multi-year project and would not make pages load faster.
- Writing our own ad blocker. uBlock Origin and Privacy Badger already do it better.
- Sync accounts, a VPN or any cloud service.

## Anti-goals (failure even if it works)

- Any outbound request to Mozilla or a third party that the user did not trigger.
- Orange everywhere. Orange appears only on the active tab, the shield counter, focus rings and the logo.
- Using the Firefox name, logo or trademarks in our branding.

## Constraints

- Windows 11 is the first platform.
- Firefox source and toolchains are very large (see Build size below).
- Extensions are GPL or MPL and may be redistributed with attribution.
- Mozilla trademark rules: no "Firefox" in the product name or icons.

## Approaches considered

1. **Profile and policy setup only.** Theme, `policies.json`, `user.js`, extensions. Fast (about a day), but cannot remove the AI sidebar cleanly or add our own branding or installer.
2. **Patch-set fork (chosen).** The way Zen, LibreWolf and Floorp work. We keep a small set of patches, branding, config and UI code on top of the Firefox source, and rebase each release. It gives a real installer and real removal of bloat.
3. **Full fork with Rust rewrites.** Very high cost, no clear gain.

Chosen: **2**, delivered in stages, starting with the quick wins of 1 so the owner can use it early.

## Design

### Palette

| Role | Hex |
|---|---|
| Base | `#17120F` |
| Sidebar | `#120E0B` |
| Surface | `#221A15` |
| Raised | `#2C221B` |
| Border | `#3A2C22` |
| Text | `#F2E8DF` |
| Muted | `#9A8B7E` |
| Ember (accent) | `#E8742A` |
| Dark orange | `#B8501A` |
| Highlight | `#F2A65A` |

### Logo

An 18 by 13 pixel turtle, side view, with an orange shell, amber highlights and dark-orange segments. Six colors, `#2A1308` outline, `#9C6B3F` skin. It must stay readable at 16 px. The app icon, new-tab mark and installer use it.

### Window

- Tabs: vertical sidebar (default) or horizontal strip, chosen in Settings. The active tab has an orange edge.
- Toolbar: back, forward, reload, address bar, tracker-shield counter, extensions, menu.
- Main menu: tracker counter, New tab, Private window, Bookmarks, History, Downloads, Extensions, Zoom, Settings. Nothing else.
- Icons: one line-icon set, one size, one stroke weight.

### Home page

Big search box, pinned sites, the day's blocked-tracker count. No ads, news or widgets. Default search engine: DuckDuckGo.

### Privacy and bloat removal

- Enterprise `policies.json`: disable telemetry, studies, Pocket, Firefox accounts, default-browser nags and update-time messaging.
- `about:config` defaults: strict tracking protection, resist fingerprinting, no search suggestions to third parties, no captive-portal or connectivity pings, no safe-browsing remote lookups beyond local lists.
- Source patches (stage 2): remove the AI sidebar and chatbot, link previews, shopping, VPN and Relay promos, sponsored tiles and new-tab widgets.
- Preinstalled and locked: uBlock Origin, Privacy Badger.

## Delivery stages

1. **Stage 1 (usable fast):** theme, home page, privacy config, extensions, tab-layout toggle, on top of stock Firefox.
2. **Stage 2 (own browser):** full source fork with rebranding, patches and an installer.
3. **Stage 3 (speed):** profiling, startup and memory trimming, small Rust helpers only where measurements show a gain.

## Decisions I made (the owner can change them)

- Vertical tabs are the default layout.
- DuckDuckGo is the default search engine.
- Stage 1 uses Firefox's built-in vertical tabs as the base, restyled.
- Windows first; Linux and macOS later.
- Artifact builds for early UI work (see Build size).

## Build size

The 40 GB figure is a safe upper estimate for building Firefox from source on Windows:

- Source tree: about 3 to 8 GB.
- Toolchains (Visual Studio Build Tools, clang, Rust, Node, NASM): about 10 GB.
- Build output: about 15 to 25 GB (millions of lines of C++, Rust and JavaScript compiled).

Artifact builds download Mozilla's prebuilt binaries and compile only UI changes. That needs only a few GB and minutes. We use artifact builds for Stage 1 and 2 UI work, and a full build only for patches that touch the engine.

## Open for the builder

- Exact Firefox ESR or release version to base on.
- Installer tooling (MSI or NSIS).
- Home-page tracker counter source (reads the extensions' blocked counts).
