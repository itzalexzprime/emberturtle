# Privacy

EmberTurtle does not collect data. There is no EmberTurtle server, no account and no analytics.
This page lists exactly what is switched off, so you can check it.

## What is switched off

| Area | What EmberTurtle does |
|---|---|
| Telemetry and reports | Telemetry, health reports, crash report submission, studies and remote experiments are disabled. The `pingsender`, `crashreporter` and `default-browser-agent` programs are deleted from the install. |
| Accounts | Firefox accounts and Sync are disabled. |
| Updates | Automatic updates are disabled (they contact Mozilla). |
| Content from Mozilla | Sponsored tiles, Firefox Suggest, Pocket, snippets, onboarding and "recommended" content are disabled. |
| AI features | The AI chatbot, smart windows, link previews, smart tab groups and generated widgets are blocked. On-device page translation is kept. |
| Network helpers | Captive-portal and connectivity checks, DNS prefetch, link prefetch and the network predictor are off. |
| Tracking | Strict tracking protection is on and locked. Fingerprint protection, Global Privacy Control and Do Not Track are on by default. |
| Search | DuckDuckGo is the default and search suggestions are off. Google is available if you choose it (start page Customize, or Settings, Search). Bing, Yandex and shopping engines are removed from the list. |

## What still connects to the internet

- **Websites you visit**, and anything those sites load.
- **addons.mozilla.org**, once, to install uBlock Origin and Privacy Badger, and later to update them.
- **Tracking-protection list updates** from the browser's built-in service (small lists, no personal data).
- **Your search engine** (DuckDuckGo by default, or Google if you choose it), when you search.

## Verify it yourself

1. Open `about:policies` to see every policy that is active.
2. Open `about:config` and search for `telemetry`, `normandy` or `healthreport`.
3. Use a network monitor (for example Wireshark or the Windows Resource Monitor) while the browser is idle.

## Reporting a privacy problem

Open an issue at <https://github.com/itzalexzprime/emberturtle/issues> and describe what you saw.
