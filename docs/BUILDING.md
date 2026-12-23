# Building EmberTurtle

EmberTurtle is built by repackaging an installed Mozilla Firefox. You do **not** need Firefox's source code,
Visual Studio or a 40 GB toolchain. The build needs about 1 GB of free disk space.

## Requirements

- Windows 10 or 11
- Mozilla Firefox installed in `C:\Program Files\Mozilla Firefox` (or pass `-FirefoxDir`)
- Windows PowerShell 5.1 (built in). The C# compiler that ships with Windows is used for the small native tools.

## Build

```powershell
# 1. Icons and artwork (only needed if assets/ changed)
.\tools\make-assets.ps1
.\tools\make-icons.ps1

# 2. The program folder: dist\release\EmberTurtle
.\tools\build.ps1 -OutRoot .\dist\release -Version 1.1.1

# 3. Setup.exe and the portable zip: dist\out
.\tools\make-installer.ps1 -BuildDir .\dist\release -OutDir .\dist\out
```

## What the build does

| Step | Script | Result |
|---|---|---|
| Copy Firefox | `build.ps1` | A private copy, your own Firefox is never modified |
| Remove programs that phone home or update | `build.ps1` | No `crashreporter`, `pingsender`, `updater`, maintenance service |
| Policies | `config/policies.json` | Telemetry, AI, accounts, promos off. Extensions force-installed |
| Default settings | `config/emberturtle-prefs.js` | Applied with autoconfig after Firefox's own defaults |
| Start | `config/emberturtle.cfg` | Sets the start page and loads EmberTurtle's features |
| Features | `browser/` | Settings, themes, workspaces, update check, and the checked channel to the start page |
| Start page | `home/` | Clock, turtle, pins, theme editor. `palette.js` is shared with the browser and the website |
| English text | `tools/english.ps1` | Only if your Firefox is not English: swaps the remaining foreign text files for the ones in Mozilla's English language pack (0.7 MB, downloaded once, SHA-256 checked) |
| Rename and rebrand | `tools/rebrand.ps1` | Names, logos, mascots and promo art replaced inside `omni.ja`; purple recolored to ember |
| Executable icon | `tools/src/IconPatcher.cs` | The turtle, and the icons people can choose, on `emberturtle-core.exe` |
| Launcher | `tools/src/Launcher.cs` | `EmberTurtle.exe`, per-user profile in `%APPDATA%\EmberTurtle` |
| Installer | `tools/src/Setup.cs` | Wizard, shortcuts, uninstaller, silent mode |

## Testing

```powershell
# Theme colors: readable text for thousands of random themes
node --test tests\palette.test.js

# The built browser, without a window, in throw-away profiles (needs Python 3)
python tests\workspaces.py .\dist\release\EmberTurtle
python tests\startpage.py .\dist\release\EmberTurtle
python tests\clicks.py .\dist\release\EmberTurtle
python tests\links.py .\dist\release\EmberTurtle
```

Screenshots:

```powershell
# Screenshot the four themes in a throw-away, offline profile (windows are moved off-screen)
.\tools\shoot-themes.ps1 -BuildDir .\dist\release\EmberTurtle

# Open built-in pages (settings, add-ons, private window)
.\tools\shoot-pages.ps1 -BuildDir .\dist\release\EmberTurtle
```

Set `EMBERTURTLE_PROFILE` to a temp folder to run `EmberTurtle.exe` without touching your real profile.

## A real source build

Compiling Firefox itself would allow deeper changes (removing code instead of hiding it), but needs the
Mozilla build tools, about 40 GB of disk space and hours of compile time. The same patches in `config/` and
`profile/` can be applied on top of such a build. This repository does not require it.
