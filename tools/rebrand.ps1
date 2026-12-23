#requires -Version 5.1
# Rewrites Firefox's names and logos inside omni.ja to EmberTurtle.
# Usage: rebrand.ps1 -AppDir <dir with omni.ja> -Assets <assets dir>
param(
    [Parameter(Mandatory)][string]$AppDir,
    [Parameter(Mandatory)][string]$Assets,
    [Parameter(Mandatory)][string]$Version
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.Drawing
$utf8 = New-Object System.Text.UTF8Encoding($false)

$rows = @(
  '....KKKKKKKK......','..KKOOHHHHOOKK....','.KOOHHDOODHHOOK...','KOOHDOOHHOODOOKSSS','KODDOOODDOOODDKSES',
  'KOOOOOOOOOOOOKKSSS','.KKKKKKKKKKKKKSSS.','..KSSK....KSSK....','..KSSK....KSSK....','..KKKK....KKKK....')
$pal = @{ K='#6B3414'; O='#E8742A'; H='#F2A65A'; D='#B8501A'; S='#C99A62'; E='#1A0D05' }
$rects = ''
for ($y = 0; $y -lt $rows.Count; $y++) {
  for ($x = 0; $x -lt $rows[$y].Length; $x++) {
    $c = [string]$rows[$y][$x]
    if ($pal.ContainsKey($c)) { $rects += "<rect x=`"$x`" y=`"$y`" width=`"1`" height=`"1`" fill=`"$($pal[$c])`"/>" }
  }
}
$turtleSvg = "<svg xmlns=`"http://www.w3.org/2000/svg`" viewBox=`"0 0 18 10`" shape-rendering=`"crispEdges`">$rects</svg>"
$wordmarkSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 56" width="280" height="56"><text x="0" y="42" font-family="Segoe UI, sans-serif" font-size="44" font-weight="600" letter-spacing="-0.5" fill="context-fill #E8742A">EmberTurtle</text></svg>'

$brandFtl = @"
-brand-shorter-name = EmberTurtle
-brand-short-name = EmberTurtle
-brand-shortcut-name = EmberTurtle
-brand-full-name = EmberTurtle
-brand-product-name = EmberTurtle
-vendor-short-name = EmberTurtle
trademarkInfo = EmberTurtle is built on Firefox. Firefox is a trademark of the Mozilla Foundation. EmberTurtle is not affiliated with Mozilla.
"@
$brandProps = "brandShorterName = EmberTurtle`r`nbrandShortName = EmberTurtle`r`nbrandFullName = EmberTurtle`r`n"

function Set-ZipEntry($zip, [string]$name, [byte[]]$bytes) {
  $old = $zip.GetEntry($name)
  if ($old) { $old.Delete() }
  $e = $zip.CreateEntry($name, [System.IO.Compression.CompressionLevel]::Optimal)
  $s = $e.Open(); $s.Write($bytes, 0, $bytes.Length); $s.Close()
}

# Every rule that matters reports here. A rule that never matched means Firefox changed its files:
# the build stops instead of shipping a half-rebranded browser.
$script:hits = @{}
function Add-Hit([string]$rule) { $script:hits[$rule] = 1 + [int]$script:hits[$rule] }
function Assert-Hits([string[]]$rules) {
  $missing = @($rules | Where-Object { -not $script:hits.ContainsKey($_) })
  if ($missing.Count) { throw "Rebranding found nothing to change for: $($missing -join ', '). Check these rules against this Firefox version." }
}
function Get-EntryText($zip, [string]$name) {
  $sr = New-Object IO.StreamReader($zip.GetEntry($name).Open(), $utf8)
  try { return $sr.ReadToEnd() } finally { $sr.Close() }
}
function Edit-Text([string]$text, [string]$find, [string]$replace, [string]$where) {
  if (-not $text.Contains($find)) { throw "Rebranding: '$find' not found in $where. Check this rule against this Firefox version." }
  return $text.Replace($find, $replace)
}

# Sentences that stop being true, or still say Firefox, once the browser is called EmberTurtle.
# Statements about Mozilla that stay true (its add-on policies, its certificate list) are kept.
$brandText = @(
  @{ file = 'localization/en-US/toolkit/neterror/certError.ftl'
     find = '{ -brand-short-name } is backed by the non-profit Mozilla, which administers a completely open certificate authority (CA) store.'
     put  = '{ -brand-short-name } uses the certificate authority (CA) store run by the non-profit Mozilla, which is completely open.' },
  @{ file = 'localization/en-US/browser/newtab/onboarding.ftl'
     find = 'Thank you for using { -brand-short-name }, backed by the Mozilla Foundation.'
     put  = 'Thank you for using { -brand-short-name }.' },
  @{ file = 'localization/en-US/devtools/client/application.ftl'
     find = 'Firefox DevTools error'; put = 'EmberTurtle DevTools error' },
  @{ file = 'localization/en-US/browser/policies/policies-descriptions.ftl'
     find = 'Disable the Firefox Screenshots feature.'; put = 'Disable the Screenshots feature.' },
  # About window: EmberTurtle's version, its own privacy page
  @{ file = 'localization/en-US/browser/aboutDialog.ftl'
     find = 'aboutDialog-version = { $version } ({ $bits }-bit)'
     put  = "aboutDialog-version = $Version, built on Firefox { `$version } ({ `$bits }-bit)" },
  @{ file = 'chrome/browser/content/browser/aboutDialog.xhtml'
     find = 'href="https://www.mozilla.org/privacy/firefox/?utm_source=firefox-browser&#38;utm_medium=firefox-desktop&#38;utm_campaign=about-dialog"'
     put  = 'href="https://github.com/itzalexzprime/emberturtle/blob/main/docs/PRIVACY.md"' },
  # Settings: our own About page, no sponsors, no data collection page, one list of icons
  @{ file = 'chrome/browser/content/browser/preferences/preferences.js'
     find = 'groupIds: ["updates", "support", "newsletter"],'; put = 'groupIds: ["emberturtleVersion", "emberturtleHelp"],' },
  @{ file = 'chrome/browser/content/browser/preferences/preferences.js'
     find = 'module: "chrome://browser/content/preferences/config/about-firefox.mjs",'
     put  = 'module: "chrome://browser/content/preferences/config/emberturtle.mjs",' },
  @{ file = 'chrome/browser/content/browser/preferences/preferences.js'
     find = 'groupIds: ["defaultBrowserHome", "startupHome", "homepage", "home"],'
     put  = 'groupIds: ["defaultBrowserHome", "startupHome", "homepage"],' },
  @{ file = 'chrome/browser/content/browser/preferences/preferences.js'
     find = 'groupIds: ["notificationsEntry", "permissions", "dataCollection"],'; put = 'groupIds: ["notificationsEntry", "permissions"],' },
  @{ file = 'chrome/browser/content/browser/preferences/preferences.js'
     find = 'groupIds: ["browserIconBasic", "browserIconBonus"],'; put = 'groupIds: ["browserIconBasic"],' },
  @{ file = 'chrome/browser/content/browser/preferences/preferences.xhtml'
     find = 'support-page="preferences"'; put = 'href="https://github.com/itzalexzprime/emberturtle/issues/new/choose"' },
  @{ file = 'chrome/browser/content/browser/preferences/config/appearance.mjs'; find = 'controlAttrs: { badge: "new" },'; put = '' },
  @{ file = 'moz-src/browser/components/shell/CustomIconManager.sys.mjs'; find = "    gated: true,`n"; put = '' },
  @{ file = 'moz-src/browser/components/shell/CustomIconManager.sys.mjs'
     find = "  pride: Object.freeze({`n    iconResourceId: 1106, // IDI_CUSTOM_PRIDE`n    preview: `"chrome://browser/content/icons/pride.ico`",`n    l10nId: `"appearance-browser-icon-pride`",`n  }),`n"; put = '' },
  # Firefox only updates shortcuts that it made itself. Add the ones EmberTurtle's installer made.
  @{ file = 'moz-src/browser/components/shell/CustomIconManager.sys.mjs'
     find = '.map(entry => entry.path);'
     put  = '.map(entry => entry.path).concat(await ChromeUtils.importESModule("resource://emberturtle/Shortcuts.sys.mjs").Shortcuts.own());' },
  @{ file = 'localization/en-US/browser/preferences/browserIcon.ftl'; find = '.label = Retro 2004'; put = '.label = Blueberry' },
  @{ file = 'localization/en-US/browser/preferences/browserIcon.ftl'; find = '.label = Retro 2017'; put = '.label = Moss' },
  @{ file = 'localization/en-US/browser/preferences/browserIcon.ftl'; find = '.label = Kit'; put = '.label = Sleepy' },
  @{ file = 'localization/en-US/browser/preferences/browserIcon.ftl'; find = '.label = Pixelated'; put = '.label = Hatchling' },
  @{ file = 'localization/en-US/browser/preferences/browserIcon.ftl'; find = '.label = Momo'; put = '.label = Hiding' },
  @{ file = 'localization/en-US/browser/preferences/browserIcon.ftl'; find = "    .description = Created by @heyheymomodraws"; put = '' }
)
function Update-BrandText($zip, [string]$name) {
  foreach ($rule in $brandText) {
    if ($rule.file -ne $name) { continue }
    Set-ZipEntry $zip $name ($utf8.GetBytes((Edit-Text (Get-EntryText $zip $name) $rule.find $rule.put $name)))
    Add-Hit $name
  }
}

function Get-EntryBytes($entry) {
  $ms = New-Object System.IO.MemoryStream
  $s = $entry.Open(); $s.CopyTo($ms); $s.Close()
  return ,$ms.ToArray()
}

# Renders the transparent turtle centered into a bitmap of the same size as the file it replaces
function New-LogoPng([int]$w, [int]$h) {
  $src = [System.Drawing.Image]::FromFile((Join-Path $Assets 'turtle.png'))
  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.PixelOffsetMode = 'HighQuality'
  $side = [math]::Min($w, $h)
  $g.DrawImage($src, [int](($w - $side) / 2), [int](($h - $side) / 2), $side, $side)
  $g.Dispose(); $src.Dispose()
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
  return ,$ms.ToArray()
}


function New-BlankPng([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
  return ,$ms.ToArray()
}
function Get-PngSize([byte[]]$b) {
  # PNG header: width and height are big-endian ints at offsets 16 and 20
  $w = ($b[16] -shl 24) -bor ($b[17] -shl 16) -bor ($b[18] -shl 8) -bor $b[19]
  $h = ($b[20] -shl 24) -bor ($b[21] -shl 16) -bor ($b[22] -shl 8) -bor $b[23]
  return @($w, $h)
}


# Promo and illustration art from Firefox that EmberTurtle replaces with nothing at all
$blankPattern = '(?i)(desktop-to-mobile-banner|private-promo-asset|callout-tab-pickup|mr-rtamo-background-image|confetti|person-typing|sync-illustration(-issue)?|send-to-device|lockwise|monitor|focus-logo|splash-logo|mozapps/extensions/line)\.svg$'
$blankSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" width="1" height="1"></svg>'

# Error pages (no connection, security error, malformed URL) and the license page get the turtle
$turtlePattern = '(?i)(^|/)contentaccessible/illustrations/[^/]+\.svg$|/global/illustrations/(error-[^/]+|about-license)\.svg$'
# More Firefox illustrations that EmberTurtle removes: empty states, AI window art, tab-group promos
$blankPattern2 = '(?i)firefoxview/(history-empty|synced-tabs-empty|synced-tabs-error)\.svg$|/browser/illustrations/[^/]+\.svg$|default-browser-notification-privacy-image\.svg$|/aiwindow/assets/(?!error-outline|warning)[^/]+\.svg$'

function Test-Mascot([string]$n) {
  if ($n -notmatch '\.(svg|png|gif)$') { return $false }
  if ($n -match 'migration/brands|/devtools/|webcompat|content/branding/') { return $false }
  if ($n -match $turtlePattern) { return $true }
  if ($n -match $blankPattern -or $n -match $blankPattern2) { return $true }
  if ($n -match '(?i)extensions-panel-empty') { return $true }
  return ($n -match '(?i)(^|/)[^/]*(kit|fox|mascot)[^/]*\.(svg|png|gif)$')
}

function Get-ImageSize([byte[]]$b) {
  if ($b.Length -gt 10 -and $b[0] -eq 0x47 -and $b[1] -eq 0x49 -and $b[2] -eq 0x46) {
    return @(($b[6] + 256 * $b[7]), ($b[8] + 256 * $b[9]))
  }
  if ($b.Length -gt 24 -and $b[1] -eq 0x50 -and $b[2] -eq 0x4E -and $b[3] -eq 0x47) { return (Get-PngSize $b) }
  return $null
}

function Set-MascotReplacement($zip, [string]$n) {
  if ($n -match $turtlePattern) { Set-ZipEntry $zip $n ($utf8.GetBytes($turtleSvg)); return $true }
  if ($n -match $blankPattern -or $n -match $blankPattern2) { Set-ZipEntry $zip $n ($utf8.GetBytes($blankSvg)); return $true }
  if ($n -match '\.svg$') { Set-ZipEntry $zip $n ($utf8.GetBytes($blankSvg)); return $true }
  $dim = Get-ImageSize (Get-EntryBytes $zip.GetEntry($n))
  if ($dim -and $dim[0] -gt 0 -and $dim[1] -gt 0) { Set-ZipEntry $zip $n (New-BlankPng $dim[0] $dim[1]); return $true }
  return $false
}
# ---- browser\omni.ja
$omni = Join-Path $AppDir 'browser\omni.ja'
$fs = [IO.File]::Open($omni, 'Open', 'ReadWrite')
$zip = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Update)
$names = @($zip.Entries | ForEach-Object { $_.FullName })
$changed = 0
foreach ($n in $names) {
  if ($n -match '^localization/[^/]+/branding/brand\.ftl$') { Set-ZipEntry $zip $n ($utf8.GetBytes($brandFtl)); $changed++; Add-Hit 'brand.ftl' }
  elseif ($n -match '^chrome/[^/]+/locale/branding/brand\.properties$') { Set-ZipEntry $zip $n ($utf8.GetBytes($brandProps)); $changed++; Add-Hit 'brand.properties' }
  elseif ($n -match '^chrome/[^/]+/locale/browser/appstrings\.properties$') {
    # Only the messages after the "=", never the names before it
    $t = [regex]::Replace((Get-EntryText $zip $n), '(?m)(?<=^[^#=\r\n]+=.*)Firefox', 'EmberTurtle')
    Set-ZipEntry $zip $n ($utf8.GetBytes($t)); $changed++; Add-Hit 'appstrings.properties'
  }
  elseif ($n -match '^chrome/browser/content/branding/icon(16|32|48|64|128)\.png$') {
    Set-ZipEntry $zip $n ([IO.File]::ReadAllBytes((Join-Path $Assets "icon-$($Matches[1]).png"))); $changed++; Add-Hit "icon$($Matches[1]).png"
  }
  elseif ($n -match '^chrome/browser/content/branding/(about-logo|about-logo-private|about)(@2x)?\.png$') {
    $dim = Get-PngSize (Get-EntryBytes $zip.GetEntry($n))
    Set-ZipEntry $zip $n (New-LogoPng $dim[0] $dim[1]); $changed++; Add-Hit 'about-logo.png'
  }
  elseif ($n -match '^chrome/browser/content/browser/icons/([a-z0-9-]+)\.ico$') {
    # Pictures in the icon picker. An icon that EmberTurtle does not offer becomes the plain turtle.
    $own = Join-Path $Assets "icons\$($Matches[1]).ico"
    if (-not (Test-Path $own)) { $own = Join-Path $Assets 'emberturtle.ico' }
    Set-ZipEntry $zip $n ([IO.File]::ReadAllBytes($own)); $changed++; Add-Hit 'icon picker'
  }
  elseif ($n -eq 'chrome/browser/content/branding/document.ico') {
    Set-ZipEntry $zip $n ([IO.File]::ReadAllBytes((Join-Path $Assets 'emberturtle.ico'))); $changed++; Add-Hit 'document.ico'
  }
  elseif ($n -match 'wordmark\.svg$') { Set-ZipEntry $zip $n ($utf8.GetBytes($wordmarkSvg)); $changed++; Add-Hit 'wordmark.svg' }
  elseif ($n -match '(branding/about-logo\.svg|branding/document_pdf\.svg|browser/logos/firefox\.svg|browser/logos/share-firefox\.svg|classic/browser/sidebar/firefox\.svg|classic/browser/window-firefox\.svg|builtin-addons/newtab/data/data/content/assets/firefox\.svg)$') {
    Set-ZipEntry $zip $n ($utf8.GetBytes($turtleSvg)); $changed++; Add-Hit 'logo.svg'
  }
  elseif ($n -eq 'defaults/preferences/firefox-branding.js') {
    $t = Edit-Text (Get-EntryText $zip $n) 'pref("startup.homepage_welcome_url", "about:welcome");' 'pref("startup.homepage_welcome_url", "");' $n
    Set-ZipEntry $zip $n ($utf8.GetBytes($t)); $changed++; Add-Hit 'firefox-branding.js'
  }
  elseif ($n -eq 'chrome/browser/content/browser/preferences/preferences.js') {
    # Settings opens on the Sync/account pane by default in this Firefox version. EmberTurtle has no accounts.
    $t = Edit-Text (Get-EntryText $zip $n) '? "paneSync"' '? "paneHome"' $n
    $t = Edit-Text $t 'redesignEnabled ? "sync" : "general"' 'redesignEnabled ? "home" : "general"' $n
    Set-ZipEntry $zip $n ($utf8.GetBytes($t)); $changed++; Add-Hit 'preferences.js'
  }
  elseif ($n -match 'builtin-addons/newtab/data/css/(nova/)?activity-stream\.css$') {
    # New-tab page: a bigger logo and wordmark
    $t = Get-EntryText $zip $n
    $t += "`n.logo-and-wordmark{gap:20px !important}`n.logo-and-wordmark .logo{width:112px !important;height:112px !important;background-size:112px !important}`n.logo-and-wordmark .wordmark{width:280px !important;height:56px !important;background-size:contain !important;background-repeat:no-repeat !important;margin-inline-start:0 !important}`n"
    Set-ZipEntry $zip $n ($utf8.GetBytes($t)); $changed++; Add-Hit 'activity-stream.css'
  }
  elseif (Test-Mascot $n) { if (Set-MascotReplacement $zip $n) { $changed++; Add-Hit 'browser mascots' } }
  Update-BrandText $zip $n
}
Set-ZipEntry $zip 'chrome/browser/content/browser/preferences/config/emberturtle.mjs' ([IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'settings-about.mjs')))
$zip.Dispose(); $fs.Dispose()
Write-Host "browser\omni.ja: $changed entries rebranded"

# ---- omni.ja (toolkit): brand names
$omni2 = Join-Path $AppDir 'omni.ja'
$fs = [IO.File]::Open($omni2, 'Open', 'ReadWrite')
$zip = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Update)
$changed = 0
foreach ($n in @($zip.Entries | ForEach-Object { $_.FullName })) {
  if ($n -match '^localization/[^/]+/toolkit/branding/brandings\.ftl$') {
    $t = Get-EntryText $zip $n
    # Case-sensitive: message names such as -firefox-home-brand-name must stay as they are
    $t = $t -creplace 'Mozilla Firefox', 'EmberTurtle' -creplace 'Firefox', 'EmberTurtle' -replace '(?m)^(-vendor-short-name\s*=\s*).*$', '${1}EmberTurtle'
    Set-ZipEntry $zip $n ($utf8.GetBytes($t)); $changed++; Add-Hit 'brandings.ftl'
  }
  elseif (Test-Mascot $n) { if (Set-MascotReplacement $zip $n) { $changed++; Add-Hit 'toolkit mascots' } }
  Update-BrandText $zip $n
}
$zip.Dispose(); $fs.Dispose()
Write-Host "omni.ja: $changed entries rebranded"
Assert-Hits (@('brand.ftl', 'brand.properties', 'icon16.png', 'icon32.png', 'icon48.png', 'icon64.png', 'icon128.png',
  'about-logo.png', 'document.ico', 'wordmark.svg', 'logo.svg', 'firefox-branding.js', 'preferences.js',
  'activity-stream.css', 'appstrings.properties', 'icon picker', 'browser mascots', 'toolkit mascots', 'brandings.ftl') + @($brandText | ForEach-Object { $_.file }))

# ---- Recolor Firefox's purple/violet (private browsing, promos, tokens) to ember tones.
# Any color with a hue between 235 and 300 degrees and some saturation keeps its lightness and
# saturation but moves to the ember hue (24 degrees). Works on hex and rgb()/rgba() in css, svg
# and theme json files.
Add-Type -TypeDefinition @"
using System;
using System.Text.RegularExpressions;
public static class Recolor {
  static readonly Regex Hex = new Regex(@"#([0-9a-fA-F]{8}|[0-9a-fA-F]{6})(?![0-9a-zA-Z])");
  static readonly Regex Rgb = new Regex(@"rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})");
  const double TargetHue = 24.0;

  static void ToHsl(double r, double g, double b, out double h, out double s, out double l) {
    r /= 255; g /= 255; b /= 255;
    double max = Math.Max(r, Math.Max(g, b)), min = Math.Min(r, Math.Min(g, b));
    l = (max + min) / 2; double d = max - min;
    if (d == 0) { h = 0; s = 0; return; }
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max == r) h = ((g - b) / d + (g < b ? 6 : 0)); else if (max == g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h *= 60;
  }
  static double Hue2Rgb(double p, double q, double t) {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1.0 / 6) return p + (q - p) * 6 * t;
    if (t < 0.5) return q;
    if (t < 2.0 / 3) return p + (q - p) * (2.0 / 3 - t) * 6;
    return p;
  }
  static void FromHsl(double h, double s, double l, out int r, out int g, out int b) {
    h /= 360;
    double q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    r = (int)Math.Round(Hue2Rgb(p, q, h + 1.0 / 3) * 255);
    g = (int)Math.Round(Hue2Rgb(p, q, h) * 255);
    b = (int)Math.Round(Hue2Rgb(p, q, h - 1.0 / 3) * 255);
  }
  static bool Shift(int r, int g, int b, out int nr, out int ng, out int nb) {
    double h, s, l; ToHsl(r, g, b, out h, out s, out l);
    nr = r; ng = g; nb = b;
    if (h < 235 || h > 300 || s < 0.15 || l < 0.03 || l > 0.97) return false;
    FromHsl(TargetHue, s, l, out nr, out ng, out nb);
    return true;
  }
  public static string Apply(string text) {
    text = Hex.Replace(text, m => {
      string v = m.Groups[1].Value;
      int r = Convert.ToInt32(v.Substring(0, 2), 16), g = Convert.ToInt32(v.Substring(2, 2), 16), b = Convert.ToInt32(v.Substring(4, 2), 16);
      int nr, ng, nb;
      if (!Shift(r, g, b, out nr, out ng, out nb)) return m.Value;
      return "#" + nr.ToString("x2") + ng.ToString("x2") + nb.ToString("x2") + (v.Length == 8 ? v.Substring(6, 2) : "");
    });
    text = Rgb.Replace(text, m => {
      int r = int.Parse(m.Groups[1].Value), g = int.Parse(m.Groups[2].Value), b = int.Parse(m.Groups[3].Value);
      int nr, ng, nb;
      if (r > 255 || g > 255 || b > 255 || !Shift(r, g, b, out nr, out ng, out nb)) return m.Value;
      return m.Value.Substring(0, m.Value.IndexOf('(') + 1) + nr + ", " + ng + ", " + nb;
    });
    return text;
  }
}
"@

foreach ($file in @((Join-Path $AppDir 'browser\omni.ja'), (Join-Path $AppDir 'omni.ja'))) {
  $fs = [IO.File]::Open($file, 'Open', 'ReadWrite')
  $zip = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Update)
  $recolored = 0
  foreach ($n in @($zip.Entries | ForEach-Object { $_.FullName })) {
    $isTarget = ($n -match '\.(css|svg)$') -or ($n -match '\.json$' -and $n -match '(?i)theme')
    if (-not $isTarget -or $n -match '/devtools/|pdfjs|webcompat') { continue }
    $e = $zip.GetEntry($n)
    if ($e.Length -gt 2000000) { continue }
    $sr = New-Object IO.StreamReader($e.Open(), $utf8); $text = $sr.ReadToEnd(); $sr.Close()
    $new = [Recolor]::Apply($text)
    if ($new -ne $text) { Set-ZipEntry $zip $n ($utf8.GetBytes($new)); $recolored++ }
  }
  $zip.Dispose(); $fs.Dispose()
  if ($recolored -eq 0) { throw "Recoloring changed nothing in $file. Check the color rules against this Firefox version." }
  Write-Host ("{0}: {1} files recolored" -f (Split-Path $file -Leaf), $recolored)
}
