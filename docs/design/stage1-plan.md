# EmberTurtle Stage 1 Implementation Plan

> **For agentic workers:** use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** A launchable EmberTurtle (separate copy of the installed Firefox, own profile) with privacy hardening, bloat removed, ember theme, own home page, vertical/horizontal tabs, uBlock Origin and Privacy Badger.

**Architecture:** `build.ps1` copies the installed Firefox into `out/app`, adds enterprise policies and autoconfig, creates `out/profile` (user.js, userChrome.css), and writes a launcher. No Firefox source download. `clean.ps1` removes `out/`.

**Tech Stack:** PowerShell, Firefox enterprise policies (AIControls, FirefoxHome, ExtensionSettings), autoconfig, userChrome CSS, static HTML home page.

**Spec:** `docs/superpowers/specs/2026-12-16-emberturtle-design.md`

## Global Constraints

- Never modify `C:\Program Files\Mozilla Firefox` or the user's own Firefox profile.
- No outbound requests except user-triggered ones and the two extension installs from addons.mozilla.org.
- Palette: base `#17120F`, sidebar `#120E0B`, surface `#221A15`, raised `#2C221B`, border `#3A2C22`, text `#F2E8DF`, muted `#9A8B7E`, ember `#E8742A`.
- Default search: DuckDuckGo. Default tab layout: vertical.
- Output (`out/`) is disposable and removable with `clean.ps1`.

## Review Focus

- Profile path contains Cyrillic characters: launcher and file URLs must work.
- Firefox updated later: rerun `build.ps1` to refresh the copy.
- Locked policies must not stop the user from switching tab layout.
- Home page must work with no network and empty storage.
- Extension install fails offline: browser must still start.

### Task 1: Config files
**Files:** `stage1/config/policies.template.json`, `stage1/config/autoconfig.js`, `stage1/config/emberturtle.cfg.template`, `stage1/profile/user.js`
- [ ] Policies: telemetry, studies, Pocket, accounts, AIControls blocked, FirefoxHome stripped, FirefoxSuggest off, tracking protection locked, DuckDuckGo, force-installed uBlock Origin and Privacy Badger, homepage URL placeholder.
- [ ] user.js: telemetry, VPN promo, shopping, sponsored, ML prefs off; vertical tabs on; compact density.

### Task 2: Theme
**Files:** `stage1/profile/chrome/userChrome.css`, `stage1/profile/chrome/userContent.css`
- [ ] Palette variables, orange only on active tab edge, focus ring, shield. Hide Firefox View, account button, promo UI.

### Task 3: Home page
**Files:** `stage1/home/index.html`
- [ ] Pixel turtle, greeting, DuckDuckGo search form, pinned sites in localStorage, works offline.

### Task 4: Build and clean scripts
**Files:** `stage1/build.ps1`, `stage1/clean.ps1`
- [ ] `build.ps1` produces `out/app`, `out/profile`, `out/EmberTurtle.cmd`. `clean.ps1` deletes `out/` and reports freed MB.

### Task 5: Verify
- [ ] Policies JSON parses; headless screenshot of home page; launch the browser and confirm policies are active at `about:policies`.
