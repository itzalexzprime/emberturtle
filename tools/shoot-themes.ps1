#requires -Version 5.1
# Launches a built EmberTurtle once per theme in a throw-away profile and saves window screenshots.
# Only the browsers this script starts (identified by their temp profile folder) are touched or closed.
# Output: assets\shots\window-<theme>.png
param(
    [string]$BuildDir = '',
    [string[]]$Themes = @('ember', 'oled', 'grey', 'blue'),
    [int]$WaitSeconds = 20,
    [string]$Hash = '',
    [string]$Suffix = ''
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
if (-not $BuildDir) { $BuildDir = Join-Path $root 'dist\EmberTurtle' }
$core = Join-Path $BuildDir 'app\emberturtle-core.exe'
$skel = Join-Path $BuildDir 'skeleton\chrome'
$shots = Join-Path $root 'assets\shots'
New-Item -ItemType Directory -Force $shots | Out-Null

function Stop-ByProfile([string]$profile) {
    Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($profile) } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Start-Sleep -Seconds 2
}

foreach ($t in $Themes) {
    $prof = Join-Path $env:TEMP ("et-shot-$t-" + [guid]::NewGuid().ToString("N").Substring(0, 8))
    if (Test-Path $prof) { try { Remove-Item $prof -Recurse -Force -ErrorAction Stop } catch { Start-Sleep -Seconds 3; Remove-Item $prof -Recurse -Force -ErrorAction SilentlyContinue } }
    New-Item -ItemType Directory -Force (Join-Path $prof 'chrome') | Out-Null
    Copy-Item "$skel\*" (Join-Path $prof 'chrome') -Force
    $prefs = "user_pref(`"emberturtle.theme`", `"$t`");`r`nuser_pref(`"network.proxy.type`", 1);`r`nuser_pref(`"network.proxy.http`", `"127.0.0.1`");`r`nuser_pref(`"network.proxy.http_port`", 9);`r`nuser_pref(`"network.proxy.ssl`", `"127.0.0.1`");`r`nuser_pref(`"network.proxy.ssl_port`", 9);`r`n"
    [IO.File]::WriteAllText((Join-Path $prof 'user.js'), $prefs, (New-Object System.Text.UTF8Encoding($false)))
    $homeUrl = ([System.Uri](Join-Path $BuildDir 'home\index.html')).AbsoluteUri + "#theme=$t&accent=auto$Hash"
    Start-Process $core -ArgumentList @('-profile', "`"$prof`"", '-no-remote', $homeUrl)
    Start-Sleep -Seconds $WaitSeconds
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'capture-window.ps1') -ProfileMatch $prof -OutFile (Join-Path $shots "window-$t$Suffix.png")
    Stop-ByProfile $prof
    Remove-Item $prof -Recurse -Force -ErrorAction SilentlyContinue
}
Write-Host "Screenshots in $shots"
