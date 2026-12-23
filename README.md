# <img src="assets/icon-64.png" alt="" width="32" height="32"> EmberTurtle

<p align="center">
  <img src="assets/banner.png" alt="EmberTurtle: a fast, private browser" width="100%">
</p>

<p align="center">
  <a href="https://github.com/itzalexzprime/emberturtle/releases/latest"><img src="https://img.shields.io/github/v/release/itzalexzprime/emberturtle?style=for-the-badge&color=e8742a&labelColor=17120f" alt="Latest release"></a>
  <a href="https://github.com/itzalexzprime/emberturtle/releases"><img src="https://img.shields.io/github/downloads/itzalexzprime/emberturtle/total?style=for-the-badge&color=e8742a&labelColor=17120f" alt="Downloads"></a>
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-e8742a?style=for-the-badge&labelColor=17120f" alt="Windows 10 and 11">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/itzalexzprime/emberturtle?style=for-the-badge&color=e8742a&labelColor=17120f" alt="MIT license"></a>
</p>

<p align="center">
  A fast, private browser built on Firefox's engine.<br>
  No tracking, no accounts, no AI sidebar, no promos. Your own internet experience.
</p>

<p align="center">
  <a href="https://github.com/itzalexzprime/emberturtle/releases/latest"><b>Download for Windows</b></a>
  &nbsp;·&nbsp;
  <a href="https://itzalexzprime.github.io/emberturtle/">Website</a>
  &nbsp;·&nbsp;
  <a href="https://itzalexzprime.github.io/emberturtle/help.html">Help</a>
  &nbsp;·&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
  &nbsp;·&nbsp;
  <a href="docs/INSTALL.md">Setup help</a>
  &nbsp;·&nbsp;
  <a href="docs/PRIVACY.md">Privacy</a>
</p>

<p align="center">
  <img src="assets/themes.png" alt="EmberTurtle with the themes Ember, OLED black, Blue and one made in the theme editor" width="100%">
</p>

### FAKES

#### Check what you run. Download only from the [Releases page of this repository](https://github.com/itzalexzprime/emberturtle/releases). Copies on other sites, in ads or in search results can contain malware, and the real repository can be hard to find. Compare the SHA-256 checksum with the one in the release notes before you run the installer.

### ANTIVIRUS

#### The installer is not code-signed yet, so Windows SmartScreen shows a blue warning for it, and some antivirus tools can be cautious about any new unsigned program. Everything is built from the scripts in this repository (see [Building](docs/BUILDING.md)). If your antivirus blocks the file, you can check its hash against the release notes or build it yourself.

## ⚙️ Usage

1. Download `EmberTurtle-Setup-1.1.1.exe` from the [latest release](https://github.com/itzalexzprime/emberturtle/releases/latest).
2. Run it. If Windows shows "Windows protected your PC", choose **More info**, then **Run anyway**.
3. Press **Install**. It installs for your user only and needs no administrator rights.
4. Press **Finish**. EmberTurtle opens, and uBlock Origin and Privacy Badger install in the first minute (this needs internet once).
5. On the start page, press **Customize** to pick a theme, make your own, and switch features on or off.

Prefer no installer? Use `EmberTurtle-Portable-1.1.1.zip`: unzip anywhere and run `EmberTurtle.exe`.

Silent install for scripts: `EmberTurtle-Setup-1.1.1.exe /S` (add `/D=D:\Apps\EmberTurtle` for another folder).

## ✨ Why EmberTurtle

- **No tracking.** Telemetry, studies, crash reports, sponsored tiles, remote experiments and Firefox accounts are switched off, and the programs that phone home are removed from the install.
- **Blocking built in.** [uBlock Origin](https://github.com/gorhill/uBlock) and [Privacy Badger](https://privacybadger.org/) install on first run. Strict tracking protection and fingerprint protection are on.
- **No bloat.** No AI chatbot or smart windows, no VPN or Relay promos, no Pocket, no shopping helpers, no weather or stock widgets, no "import your history" banners, no mascot.
- **Your layout.** Vertical or horizontal tabs, compact or normal density, bookmarks bar on or off.
- **Workspaces.** Separate sets of tabs for school, games or work in one window. Switch with a button or Ctrl+Shift+1 to 9.
- **Theme editor.** Pick up to 5 colors and EmberTurtle builds a readable theme for the whole browser. Share it with a link.
- **A living start page.** A pixel clock, your pinned sites, and a turtle that walks on the search box, sleeps at night and grows its shell as trackers get blocked.
- **Your choice.** Clock, turtle, animations, workspaces and more each have a switch in Customize, Features.
- **Four built-in themes.** Ember (default), OLED black, Grey and Blue, with six accent colors. Orange is used sparingly: the active tab edge, focus rings and the shield.
- **Your search engine.** DuckDuckGo is the default. Google is one click away on the start page, or in Settings.
- **English interface.** No matter which language the base Firefox was built in.

## ℹ️ What is in the download

| File | What it is |
|---|---|
| `EmberTurtle-Setup-1.1.1.exe` | The installer (and uninstaller). Recommended |
| `EmberTurtle-Portable-1.1.1.zip` | The same files without an installer |
| `EmberTurtle.exe` | The launcher. Starts the browser with your profile in `%APPDATA%\EmberTurtle` |
| `app\` | The browser itself (Firefox 162.0.2, rebranded) with EmberTurtle's policies and defaults |
| `home\` | The start page |
| `skeleton\chrome\` | The theme files, copied into your profile on every start |
| `Uninstall.exe` | Removes the program and, if you choose, your data |

## ☑️ Common questions and problems

### Windows says "protected your PC"
The installer is not code-signed yet. Choose **More info**, then **Run anyway**. You can verify the file first with `Get-FileHash .\EmberTurtle-Setup-1.1.1.exe -Algorithm SHA256` and compare it with the release notes.

### uBlock Origin or Privacy Badger is missing
They install on the first run and need an internet connection once. Wait a minute, then open the extensions button in the toolbar. If your network blocks addons.mozilla.org, install them manually from there.

### I want Google as my search engine
Open **Settings, Search** and pick **Google** under **Default search engine**. That changes the address bar. On the start page, press **Customize** and choose **Google** under **Start page search** to change its search box too. DuckDuckGo stays the default for new installs.

### I want horizontal tabs
Start page, **Customize**, **Tabs**, **Horizontal**. Or set `sidebar.verticalTabs` to `false` in `about:config`.

### A website is broken
Click the shield in the address bar to see what was blocked. In uBlock Origin or Privacy Badger you can turn blocking off for that one site.

### I want a plain page on new tabs
Start page, **Customize**, **Features**, and switch off **Start page on new tabs**.

### How do workspaces work?
Click the name left of the address bar (**Main** at first) and choose **New workspace**. Each workspace shows only its own tabs, and pinned tabs show in all of them. To move a tab, right-click it and choose **Move to workspace**. When you make your second workspace, EmberTurtle turns on **Open previous windows and tabs** in Settings, so your workspaces are still there after a restart. Removing a workspace keeps its tabs.

### How do I share my theme?
**Customize**, **Theme editor**, **Copy link**. Your friend pastes the link in the same place. The colors are inside the link, so nothing is uploaded.

### How do I move my bookmarks and passwords from another browser?
**Settings, Import data**. Your Firefox bookmarks can also be exported as an HTML file and imported.

### How do I update?
Automatic updates are off. Press **Settings, About EmberTurtle, Check for updates** now and then: it asks EmberTurtle's site for the newest version, only when you press it. Then install the newer release over the old one. Your settings stay.

### How do I uninstall?
Windows **Settings, Apps, EmberTurtle, Uninstall**. The uninstaller asks whether to also delete your bookmarks, history and settings.

### Is this a new browser engine?
No. It is Mozilla Firefox, repackaged with different defaults, a different look and many features removed. Pages render exactly as they do in Firefox. It is not affiliated with Mozilla.

### Does it replace my normal Firefox?
No. EmberTurtle has its own folder and its own profile (`%APPDATA%\EmberTurtle`), so both can be installed and used side by side.

### Some streaming sites do not play video
Sites with copy protection (DRM) need a component from Google that EmberTurtle does not download by itself. When such a site asks, choose **Enable DRM** in the bar at the top, wait a minute and reload the page. If it still does not play, open an [issue](https://github.com/itzalexzprime/emberturtle/issues) with the site name.

### How do I change the browser icon?
**Settings, Appearance, Browser icon**. It also changes on the desktop, in the Start menu and on the taskbar.

### I did not find my problem
More answers are on the [help page](https://itzalexzprime.github.io/emberturtle/help.html). Otherwise open an [issue](https://github.com/itzalexzprime/emberturtle/issues) and say what you did, what you expected and what happened. Screenshots help.

## 🎨 Themes and customizing

<p align="center"><img src="assets/customize.png" alt="The Customize panel on the EmberTurtle start page" width="80%"></p>

| Setting | Options |
|---|---|
| Theme | Ember, OLED black, Grey, Blue, or your own |
| Theme editor | 1 to 5 colors, dark or light, color strength |
| Features | Clock, 24-hour clock, turtle, animations, site icons, start page on new tabs, workspaces |
| Accent | Auto, Ember, Amber, Green, Blue, Pink, White |
| Search engine | DuckDuckGo (default), Google |
| Tabs | Vertical, Horizontal |
| Density | Compact, Normal |
| Bookmarks bar | Hidden, Shown |

More in [docs/CUSTOMIZE.md](docs/CUSTOMIZE.md).

## 🔒 Privacy at a glance

| Area | What EmberTurtle does |
|---|---|
| Telemetry, studies, crash reports | Off. The programs that send them are deleted |
| Accounts and sync | Off |
| Automatic updates | Off (they contact Mozilla) |
| AI features | Blocked. On-device page translation is kept |
| Sponsored content and promos | Off |
| Tracking protection | Strict, locked on. Fingerprint protection on |
| Search | DuckDuckGo by default. Google is available if you choose it |

The full list, and how to check it yourself, is in [docs/PRIVACY.md](docs/PRIVACY.md).

## 🛠️ Building

EmberTurtle is a repackaged Firefox, not a new engine. The scripts copy an installed Firefox, remove telemetry and update programs, apply policies and default settings, rewrite names and artwork inside the browser's resource archives, patch the executable icon and pack one installer. No source build is needed. If the installed Firefox is not English, the build downloads Mozilla's small English language pack.

```powershell
.\tools\build.ps1 -OutRoot .\dist\release
.\tools\make-installer.ps1 -BuildDir .\dist\release -OutDir .\dist\out
```

Details: [docs/BUILDING.md](docs/BUILDING.md).

## Honest limits

- Windows only for now.
- The installer is not code-signed, so SmartScreen warns on first run.
- It is a repackaged Firefox 162.0.2, so it gets a newer Firefox only when a new EmberTurtle build is made.
- There are no automatic security updates. Use **Check for updates** and install the newer release.

## ⭐ Support the project

If EmberTurtle is useful to you, press the **star** at the top of the page and tell a friend. It helps other people find it.

## ⚖️ License

EmberTurtle's scripts, theme, start page, installer and artwork are MIT licensed ([LICENSE](LICENSE)). The bundled browser is Mozilla Firefox under the Mozilla Public License 2.0, with source links in [NOTICE.md](NOTICE.md). EmberTurtle is not affiliated with or endorsed by Mozilla. Firefox is a trademark of the Mozilla Foundation.

## 🩷 Thanks to the contributors

[![Contributors](https://contrib.rocks/image?repo=itzalexzprime/emberturtle)](https://github.com/itzalexzprime/emberturtle/graphs/contributors)
