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

# 2. The program folder: dist\release\EmberTurtle
.\tools\build.ps1 -OutRoot .\dist\release -Version 1.0.0

# 3. Setup.exe and the portable zip: dist\out
.\tools\make-installer.ps1 -BuildDir .\dist\release -OutDir .\dist\out -Version 1.0.0
```

## What the build does

| Step | Script | Result |
|---|---|---|
| Copy Firefox | `build.ps1` | A private copy, your own Firefox is never modified |
| Remove programs that phone home or update | `build.ps1` | No `crashreporter`, `pingsender`, `updater`, maintenance service |
| Policies | `config/policies.json` | Telemetry, AI, accounts, promos off. Extensions force-installed |
| Default settings | `config/emberturtle-prefs.js` | Applied with autoconfig after Firefox's own defaults |
| Start page and settings hook | `config/emberturtle.cfg` | New tab page, theme switching |
| Rename and rebrand | `tools/rebrand.ps1` | Names, logos, mascots and promo art replaced inside `omni.ja`; purple recolored to ember |
| Executable icon | `tools/src/IconPatcher.cs` | The turtle on `emberturtle-core.exe` |
| Launcher | `tools/src/Launcher.cs` | `EmberTurtle.exe`, per-user profile in `%APPDATA%\EmberTurtle` |
| Installer | `tools/src/Setup.cs` | Wizard, shortcuts, uninstaller, silent mode |

## Testing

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
