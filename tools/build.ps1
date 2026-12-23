#requires -Version 5.1
# Builds the EmberTurtle program folder: dist\EmberTurtle
#   EmberTurtle.exe   launcher (own icon)
#   app\              rebranded browser core (emberturtle-core.exe) + policies + defaults
#   home\             start page
#   skeleton\chrome\  theme, copied into the profile on every start
# Never touches the source Firefox install or any Firefox profile.
param(
    [string]$FirefoxDir = 'C:\Program Files\Mozilla Firefox',
    [string]$Version = '1.1.1',
    [string]$OutRoot = ''
)
$ErrorActionPreference = 'Stop'

$root  = Split-Path $PSScriptRoot -Parent
$dist  = if ($OutRoot) { $OutRoot } else { Join-Path $root 'dist' }
$out   = Join-Path $dist 'EmberTurtle'
$app   = Join-Path $out 'app'
$bin   = Join-Path $dist 'tools'
$csc   = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$ico   = Join-Path $root 'assets\emberturtle.ico'

if (-not (Test-Path (Join-Path $FirefoxDir 'firefox.exe'))) { throw "firefox.exe not found in '$FirefoxDir'. Pass -FirefoxDir." }
if (-not (Test-Path $csc)) { throw "C# compiler not found at $csc" }
if (-not (Test-Path $ico)) { & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'make-assets.ps1') }

function Invoke-Csc([string[]]$cscArgs) {
    & $csc /nologo @cscArgs
    if ($LASTEXITCODE -ne 0) { throw "csc failed: $($cscArgs -join ' ')" }
}

# 1. Build helper tools
New-Item -ItemType Directory -Force $bin | Out-Null
Invoke-Csc @('/target:exe', "/out:$bin\IconPatcher.exe", (Join-Path $PSScriptRoot 'src\IconPatcher.cs'))

# 2. Fresh copy of the browser files
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Force $app | Out-Null
robocopy $FirefoxDir $app /E /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed ($LASTEXITCODE)" }

# 3. Remove everything that phones home, updates, or is not needed
$remove = @(
    'crashreporter.exe','pingsender.exe','default-browser-agent.exe','maintenanceservice.exe',
    'maintenanceservice_installer.exe','updater.exe','updater.ini','update-settings.ini',
    'installation_telemetry.json','update_telemetry.json','install.log','private_browsing.exe',
    'private_browsing.VisualElementsManifest.xml','uninstall','crashreporter.ini',
    # Firefox's own launcher, update leftovers, Start menu tiles, and the Chrome-to-Firefox bridge
    'desktop-launcher','tobedeleted','postSigningData','precomplete','removed-files',
    'firefox.VisualElementsManifest.xml','browser\VisualElements','nmhproxy.exe',
    'browser\components\shell\assets\kit.gif',
    # Local AI engine. AI features are blocked by policy, and page translation does not use these
    'mozinference.dll','onnxruntime.dll'
)
foreach ($r in $remove) {
    $p = Join-Path $app $r
    if (Test-Path $p) { Remove-Item $p -Recurse -Force }
}

# Firefox opens this mascot PDF in its "default PDF reader" prompt: use the plain page instead
$pdf = Join-Path $app 'browser\confused_fox.pdf'
if (Test-Path $pdf) { Copy-Item (Join-Path $app 'browser\blank.pdf') $pdf -Force }

# 4. Configuration: policies, default prefs, autoconfig
$dist2 = Join-Path $app 'distribution'
New-Item -ItemType Directory -Force $dist2 | Out-Null
# Firefox's JSON parser rejects a byte-order mark, so always write UTF-8 without one
$polText = [IO.File]::ReadAllText((Join-Path $root 'config\policies.json')).TrimStart([char]0xFEFF)
$null = $polText | ConvertFrom-Json   # fail the build on invalid JSON
[IO.File]::WriteAllText((Join-Path $dist2 'policies.json'), $polText, (New-Object System.Text.UTF8Encoding($false)))
$first = [IO.File]::ReadAllBytes((Join-Path $dist2 'policies.json'))[0]
if ($first -ne 0x7B) { throw 'policies.json must start with {' }
$prefDir = Join-Path $app 'defaults\pref'
New-Item -ItemType Directory -Force $prefDir | Out-Null
Copy-Item (Join-Path $root 'config\autoconfig.js') (Join-Path $prefDir 'autoconfig.js') -Force
# Firefox loads its own firefox.js AFTER loose files in defaults\pref, so those values would be
# overwritten. Autoconfig runs after all defaults, so our prefs are applied there with defaultPref().
$utf8 = New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllText((Join-Path $prefDir 'emberturtle-early.js'),
    "pref(`"toolkit.legacyUserProfileCustomizations.stylesheets`", true);`r`n", $utf8)
$prefsSrc = [IO.File]::ReadAllText((Join-Path $root 'config\emberturtle-prefs.js'), $utf8)
$prefsCfg = [regex]::Replace($prefsSrc, '(?m)^pref\(', 'defaultPref(') + "`r`ndefaultPref(`"emberturtle.version`", `"$Version`");`r`n"
$cfgBody = [IO.File]::ReadAllText((Join-Path $root 'config\emberturtle.cfg'), $utf8)
# The first line of an autoconfig file must be a comment
[IO.File]::WriteAllText((Join-Path $app 'emberturtle.cfg'), ($cfgBody.TrimEnd() + "`r`n`r`n" + $prefsCfg), $utf8)

# EmberTurtle's own features. The palette code is shared with the start page.
$features = Join-Path $app 'emberturtle'
Copy-Item (Join-Path $root 'browser') $features -Recurse -Force
Copy-Item (Join-Path $root 'home\palette.js') $features -Force
$paletteCopy = Join-Path $root 'docs\palette.js'
if ((Get-FileHash $paletteCopy).Hash -ne (Get-FileHash (Join-Path $root 'home\palette.js')).Hash) { throw 'docs\palette.js differs from home\palette.js. Copy it over first.' }

# 5. English text, then EmberTurtle's names and logos
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'english.ps1') -AppDir $app -CacheDir (Join-Path $dist 'cache')
if ($LASTEXITCODE -ne 0) { throw 'English text step failed' }
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'rebrand.ps1') -AppDir $app -Assets (Join-Path $root 'assets') -Version $Version
if ($LASTEXITCODE -ne 0) { throw 'rebrand failed' }

# 6. Rename the core executable and give it the turtle icon
Rename-Item (Join-Path $app 'firefox.exe') 'emberturtle-core.exe'
Remove-Item (Join-Path $app 'firefox.exe.sig') -ErrorAction SilentlyContinue
$choice = @{ 1100 = 'retro2004'; 1101 = 'retro2017'; 1102 = 'minimal-dark'; 1103 = 'minimal-light'; 1104 = 'pixelated'; 1105 = 'momo'; 1107 = 'kit' }
$iconArgs = @($choice.Keys | ForEach-Object { "$_=" + (Join-Path $root "assets\icons\$($choice[$_]).ico") })
& "$bin\IconPatcher.exe" (Join-Path $app 'emberturtle-core.exe') $ico @iconArgs
if ($LASTEXITCODE -ne 0) { throw 'icon patch failed' }

# 7. Start page and theme
Copy-Item (Join-Path $root 'home') (Join-Path $out 'home') -Recurse -Force
New-Item -ItemType Directory -Force (Join-Path $out 'skeleton') | Out-Null
Copy-Item (Join-Path $root 'profile\chrome') (Join-Path $out 'skeleton\chrome') -Recurse -Force

# 8. Launcher
Invoke-Csc @('/target:winexe', "/out:$out\EmberTurtle.exe", "/win32icon:$ico", '/reference:System.Windows.Forms.dll', (Join-Path $PSScriptRoot 'src\Launcher.cs'))

# 9. Notices and version
Copy-Item (Join-Path $root 'LICENSE') (Join-Path $out 'LICENSE.txt') -Force -ErrorAction SilentlyContinue
Copy-Item (Join-Path $root 'NOTICE.md') (Join-Path $out 'NOTICE.txt') -Force -ErrorAction SilentlyContinue
[IO.File]::WriteAllText((Join-Path $out 'VERSION'), $Version)

$sizeMB = [math]::Round(((Get-ChildItem $out -Recurse -File | Measure-Object Length -Sum).Sum) / 1MB)
Write-Host "EmberTurtle $Version built: $out ($sizeMB MB)"
