#requires -Version 5.1
# Packs a built EmberTurtle folder into a single Setup.exe (with the turtle icon) and a portable zip.
# Usage: make-installer.ps1 -BuildDir <folder containing EmberTurtle\> -OutDir <folder for results>
param(
    [Parameter(Mandatory)][string]$BuildDir,
    [Parameter(Mandatory)][string]$OutDir
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root  = Split-Path $PSScriptRoot -Parent
$csc   = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$ico   = Join-Path $root 'assets\emberturtle.ico'
$src   = Join-Path $PSScriptRoot 'src\Setup.cs'
$mani  = Join-Path $PSScriptRoot 'src\app.manifest'
$app   = Join-Path $BuildDir 'EmberTurtle'
$work  = Join-Path $OutDir 'work'
if (-not (Test-Path (Join-Path $app 'EmberTurtle.exe'))) { throw "No built EmberTurtle in $app" }
New-Item -ItemType Directory -Force $OutDir, $work | Out-Null
# The build's own VERSION file is the only source, so file names and contents always agree
$Version = [IO.File]::ReadAllText((Join-Path $app 'VERSION')).Trim()
if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw "Bad version '$Version' in $app\VERSION" }
# The update check in every installed copy reads this file
$site = (Get-Content (Join-Path $root 'docs\version.json') -Raw | ConvertFrom-Json).latest
if ($site -ne $Version) { throw "docs\version.json says $site, but this build is $Version. Update it first." }
$verCs = Join-Path $work 'Version.cs'
[IO.File]::WriteAllText($verCs, "[assembly: System.Reflection.AssemblyVersion(`"$Version.0`")]`r`n[assembly: System.Reflection.AssemblyFileVersion(`"$Version.0`")]`r`n")

function Invoke-Csc([string[]]$a) { & $csc /nologo @a; if ($LASTEXITCODE -ne 0) { throw "csc failed" } }
$refs = @('/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll', '/reference:System.IO.Compression.dll', '/reference:System.IO.Compression.FileSystem.dll')

# 1. Uninstaller (small)
$un = Join-Path $work 'uninstall.exe'
Invoke-Csc (@('/target:winexe', '/optimize+', "/out:$un", "/win32icon:$ico", "/win32manifest:$mani", '/define:UNINSTALLER') + $refs + @($src, $verCs))

# 2. Payload zip with forward-slash entry names (portable and tolerant for any reader)
$zipPath = Join-Path $work 'payload.zip'
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
$fs = [IO.File]::Open($zipPath, 'Create')
$zip = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Create)
$basePath = (Resolve-Path $app).Path.TrimEnd('\') + '\'
foreach ($f in Get-ChildItem $app -Recurse -File) {
    $rel = $f.FullName.Substring($basePath.Length).Replace('\', '/')
    $e = $zip.CreateEntry($rel, [System.IO.Compression.CompressionLevel]::Optimal)
    $es = $e.Open(); $in = [IO.File]::OpenRead($f.FullName); $in.CopyTo($es); $in.Dispose(); $es.Dispose()
}
$zip.Dispose(); $fs.Dispose()
$payloadMB = [math]::Round((Get-Item $zipPath).Length / 1MB)

# 3. Setup.exe carrying payload and uninstaller
$setup = Join-Path $OutDir "EmberTurtle-Setup-$Version.exe"
Invoke-Csc (@('/target:winexe', '/optimize+', "/out:$setup", "/win32icon:$ico", "/win32manifest:$mani",
              "/resource:$zipPath,payload.zip", "/resource:$un,uninstall.exe") + $refs + @($src, $verCs))

# 4. Portable zip (same payload, renamed)
Copy-Item $zipPath (Join-Path $OutDir "EmberTurtle-Portable-$Version.zip") -Force

Remove-Item $work -Recurse -Force
$h = (Get-FileHash $setup -Algorithm SHA256).Hash
Write-Host ("Setup: {0} ({1} MB), payload {2} MB`nSHA256 {3}" -f $setup, [math]::Round((Get-Item $setup).Length / 1MB), $payloadMB, $h)
