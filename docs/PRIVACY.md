# Privacy

EmberTurtle does not collect data. There is no EmberTurtle server, no account and no analytics.
This page lists what is switched off and what still connects, so you can check it.

## What is switched off

| Area | What EmberTurtle does |
|---|---|
| Telemetry and reports | Telemetry, health reports, crash report submission, studies and remote experiments are disabled. The `pingsender`, `crashreporter` and `default-browser-agent` programs are deleted from the install. |
| Accounts | Firefox accounts and Sync are disabled. |
| Updates | Automatic updates are disabled (they contact Mozilla). |
| Content from Mozilla | Sponsored tiles, Firefox Suggest, Pocket, snippets, onboarding and "recommended" content are disabled. |
| AI features | The AI chatbot, smart windows, link previews, smart tab groups and generated widgets are blocked. On-device page translation is kept. |
| Network helpers | The permanent connection to Mozilla's push server, the country lookup, captive-portal and connectivity checks, DNS prefetch, link prefetch and the network predictor are off. |
| Tracking | Strict tracking protection is on and locked. Fingerprint protection, Global Privacy Control and Do Not Track are on by default. |
| Search | DuckDuckGo is the default and search suggestions are off. Google is available if you choose it (start page Customize, or Settings, Search). Bing, Yandex and shopping engines are removed from the list. |

## What still connects to the internet

- **Websites you visit**, and anything those sites load.
- **addons.mozilla.org**, to install uBlock Origin and Privacy Badger, and later to check for updates to your extensions.
- **uBlock Origin's filter lists** (for example from `ublockorigin.github.io`, `cdn.jsdelivr.net`, `pgl.yoyo.org`, `malware-filter.gitlab.io` and `publicsuffix.org`) and **Privacy Badger's list** (`www.eff.org`).
- **Mozilla's settings service** (`firefox.settings.services.mozilla.com` and `*.cdn.mozilla.net`), for security lists such as blocked add-ons and revoked certificates, and for tracking-protection lists.
- **Google Safe Browsing** (`safebrowsing.googleapis.com`), to download the list of known dangerous sites. This protects you from phishing and malware. Turn it off in Settings if you prefer.
- **Video codec check** (`aus5.mozilla.org`, `ciscobinary.openh264.org`), for the H.264 codec that video calls use.
- **Google's DRM component**, only after you choose to enable DRM on a site that needs it.
- **EmberTurtle's site** (`itzalexzprime.github.io`, hosted by GitHub), only when you press **Check for updates** in Settings or on the start page. It asks for the newest version number.
- **Your search engine** (DuckDuckGo by default, or Google if you choose it), when you search.

This list comes from logging every connection of a new 1.0.1 profile during its first minute. Contacts that happen later or less often may be missing: please report any you see.

## The start page

- Pins, themes and workspaces are stored on your computer only.
- Icons on pins are the ones the browser saved when you visited the site. No icon service is used.
- The turtle's shell grows with the number of trackers that the browser itself blocked. The count never leaves your computer.
- A shared theme link holds its colors after the `#`. Browsers do not send that part to the website.

## Verify it yourself

1. Open `about:policies` to see every policy that is active.
2. Open `about:config` and search for `telemetry`, `normandy` or `healthreport`.
3. Use a network monitor (for example Wireshark or the Windows Resource Monitor) while the browser is idle.

## Reporting a privacy problem

Open an issue at <https://github.com/itzalexzprime/emberturtle/issues> and describe what you saw.
