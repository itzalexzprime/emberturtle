#requires -Version 5.1
# Opens built-in pages of a built EmberTurtle in a throw-away, offline profile and saves window screenshots.
# Only browsers started here (identified by the temp profile folder) are touched.
# Output: assets\shots\page-<name>.png
param(
    [string]$BuildDir = '',
    [int]$WaitSeconds = 14
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
if (-not $BuildDir) { $BuildDir = Join-Path $root 'dist\EmberTurtle' }
$core = Join-Path $BuildDir 'app\emberturtle-core.exe'
$skel = Join-Path $BuildDir 'skeleton\chrome'
$shots = Join-Path $root 'assets\shots'
New-Item -ItemType Directory -Force $shots | Out-Null

$pages = @(
    @{ name = 'settings';  args = @('about:preferences') },
    @{ name = 'addons';    args = @('about:addons') },
    @{ name = 'private';   args = @('-private-window', 'about:privatebrowsing') },
    @{ name = 'about';     args = @('about:about') }
)

foreach ($p in $pages) {
    $prof = Join-Path $env:TEMP ("et-page-" + $p.name + "-" + [guid]::NewGuid().ToString("N").Substring(0, 8))
    if (Test-Path $prof) { Remove-Item $prof -Recurse -Force }
    New-Item -ItemType Directory -Force (Join-Path $prof 'chrome') | Out-Null
    Copy-Item "$skel\*" (Join-Path $prof 'chrome') -Force
    $prefs = "user_pref(`"network.proxy.type`", 1);`r`nuser_pref(`"network.proxy.http`", `"127.0.0.1`");`r`nuser_pref(`"network.proxy.http_port`", 9);`r`nuser_pref(`"network.proxy.ssl`", `"127.0.0.1`");`r`nuser_pref(`"network.proxy.ssl_port`", 9);`r`n"
    [IO.File]::WriteAllText((Join-Path $prof 'user.js'), $prefs, (New-Object System.Text.UTF8Encoding($false)))
    Start-Process $core -ArgumentList (@('-profile', "`"$prof`"", '-no-remote') + $p.args)
    Start-Sleep -Seconds $WaitSeconds
    try {
        & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'capture-window.ps1') -ProfileMatch $prof -OutFile (Join-Path $shots ("page-" + $p.name + ".png"))
    } catch { Write-Host "capture failed for $($p.name): $($_.Exception.Message)" }
    Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($prof) } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Start-Sleep -Seconds 2
    Remove-Item $prof -Recurse -Force -ErrorAction SilentlyContinue
}
Write-Host "Screenshots in $shots"
