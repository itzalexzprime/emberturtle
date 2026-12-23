#requires -Version 5.1
# Makes the older text files (dialogs, downloads, permission prompts) English. A Firefox installed in
# another language ships those files only in that language. The English text comes from Mozilla's own
# language pack for exactly this Firefox version, checked against Mozilla's published SHA-256 list.
# An English Firefox needs nothing, and then nothing is downloaded.
# Usage: english.ps1 -AppDir <dir with omni.ja> -CacheDir <folder for the download>
param(
    [Parameter(Mandatory)][string]$AppDir,
    [Parameter(Mandatory)][string]$CacheDir
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$foreign = '^chrome/(?!en-US/)([a-z]{2,3}(?:-[A-Za-z]+)*)/locale/(?!branding/)(.+\.properties)$'

function Open-Archive([string]$path, [string]$mode) {
    $access = if ($mode -eq 'Update') { 'ReadWrite' } else { 'Read' }
    New-Object System.IO.Compression.ZipArchive([IO.File]::Open($path, 'Open', $access), [System.IO.Compression.ZipArchiveMode]$mode)
}

function Get-LanguagePack([string]$version) {
    $name = 'win64/xpi/en-US.xpi'
    $base = "https://archive.mozilla.org/pub/firefox/releases/$version"
    New-Item -ItemType Directory -Force $CacheDir | Out-Null
    $file = Join-Path $CacheDir "en-US-$version.xpi"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $sums = (New-Object Net.WebClient).DownloadString("$base/SHA256SUMS")
    $line = @($sums -split "`n" | Where-Object { $_.Trim().EndsWith("  $name") })
    if ($line.Count -ne 1) { throw "Mozilla's checksum list for Firefox $version has no entry for $name" }
    $expected = $line[0].Substring(0, 64)
    if (-not (Test-Path $file)) { Invoke-WebRequest "$base/$name" -OutFile $file -UseBasicParsing }
    if ((Get-FileHash $file -Algorithm SHA256).Hash -ne $expected) {
        Remove-Item $file -Force
        throw "The language pack for Firefox $version does not match Mozilla's checksum. Run the build again."
    }
    return $file
}

$archives = @((Join-Path $AppDir 'browser\omni.ja'), (Join-Path $AppDir 'omni.ja'))
$needed = 0
foreach ($a in $archives) {
    $zip = Open-Archive $a 'Read'
    $needed += @($zip.Entries | Where-Object { $_.FullName -match $foreign }).Count
    $zip.Dispose()
}
if ($needed -eq 0) { Write-Host 'Text files are already English'; return }

$version = (Select-String -Path (Join-Path $AppDir 'application.ini') -Pattern '^Version=(\d+(\.\d+)+)$').Matches[0].Groups[1].Value
$pack = Open-Archive (Get-LanguagePack $version) 'Read'
$changed = 0
foreach ($a in $archives) {
    $zip = Open-Archive $a 'Update'
    foreach ($n in @($zip.Entries | ForEach-Object { $_.FullName })) {
        if ($n -notmatch $foreign) { continue }
        $rest = $Matches[2] -replace ('^' + [regex]::Escape($Matches[1]) + '/'), 'en-US/'
        $source = $pack.GetEntry("chrome/en-US/locale/$rest")
        if (-not $source) { $source = $pack.GetEntry("browser/chrome/en-US/locale/$rest") }
        if (-not $source) { throw "The English language pack has no version of $n" }
        $zip.GetEntry($n).Delete()
        $in = $source.Open(); $out = $zip.CreateEntry($n, [System.IO.Compression.CompressionLevel]::Optimal).Open()
        $in.CopyTo($out); $out.Close(); $in.Close()
        $changed++
    }
    $zip.Dispose()
}
$pack.Dispose()
Write-Host "$changed text files changed to English"
