# Install and setup help

## Install

1. Download `EmberTurtle-Setup-1.1.0.exe` from the [latest release](https://github.com/itzalexzprime/emberturtle/releases/latest).
2. Double-click it. Choose a folder (the default is `%LOCALAPPDATA%\Programs\EmberTurtle`), keep or clear the
   shortcut boxes, and press **Install**.
3. Press **Finish**. EmberTurtle starts, and uBlock Origin and Privacy Badger install in the first minute
   (this needs an internet connection once).

The installer needs no administrator rights and installs for the current user only.

## "Windows protected your PC"

The installer is not code-signed yet, so Windows SmartScreen shows a blue warning for new programs.

1. Choose **More info**.
2. Choose **Run anyway**.

You can check that the file is the one published here before running it. In PowerShell:

```powershell
Get-FileHash .\EmberTurtle-Setup-1.1.0.exe -Algorithm SHA256
```

The expected value is in the release notes.

## Silent install (for scripts)

```powershell
.\EmberTurtle-Setup-1.1.0.exe /S                      # default folder
.\EmberTurtle-Setup-1.1.0.exe /S /D=D:\Apps\EmberTurtle  # custom folder
.\EmberTurtle-Setup-1.1.0.exe /S /nodesktop /nomenu   # skip shortcuts
```

Exit code `0` means success, `3` means EmberTurtle is running from that folder.

## Portable zip

`EmberTurtle-Portable-1.1.0.zip` contains the same files. Unzip anywhere and run `EmberTurtle.exe`.
Settings are stored in `%APPDATA%\EmberTurtle`, not in the folder.

## Uninstall

Settings, **Apps**, **EmberTurtle**, **Uninstall**. The uninstaller asks whether to also delete your settings,
bookmarks and history. Silent: `Uninstall.exe /S` (keeps your data) or `Uninstall.exe /S /purge` (deletes it).

## Where things are

| What | Where |
|---|---|
| Program | `%LOCALAPPDATA%\Programs\EmberTurtle` |
| Your profile (settings, bookmarks, history) | `%APPDATA%\EmberTurtle\Profile` |
| Cache | `%APPDATA%\EmberTurtle\Profile\cache2` |

## Troubleshooting

**The extensions are missing.** They install on first run and need internet once. Open the menu, then **Extensions**.

**EmberTurtle says it is damaged.** `app\emberturtle-core.exe` is missing. Run the installer again.

**It does not start.** Close any running EmberTurtle in Task Manager, then start it again.

**I want my Firefox data.** Use **Settings**, **Import data**, or copy bookmarks from Firefox's *Library*.
