#requires -Version 5.1
# Draws the browser icons people can choose in Settings, Appearance, Browser icon: assets\icons\*.ico
# All of them are EmberTurtle's own pixel art. The file names are the slots Firefox's icon picker uses.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$out = Join-Path (Split-Path $PSScriptRoot -Parent) 'assets\icons'
New-Item -ItemType Directory -Force $out | Out-Null

$turtle = @(
  '....KKKKKKKK......', '..KKOOHHHHOOKK....', '.KOOHHDOODHHOOK...', 'KOOHDOOHHOODOOKSSS', 'KODDOOODDOOODDKSES',
  'KOOOOOOOOOOOOKKSSS', '.KKKKKKKKKKKKKSSS.', '..KSSK....KSSK....', '..KSSK....KSSK....', '..KKKK....KKKK....')
$sleepy = @(
  '..............ZZZZ', '................Z.', '...............Z..', '..............ZZZZ',
  '....KKKKKKKK......', '..KKOOHHHHOOKK....', '.KOOHHDOODHHOOK...', 'KOOHDOOHHOODOOKSSS', 'KODDOOODDOOODDKEES',
  'KOOOOOOOOOOOOKKSSS', '.KKKKKKKKKKKKKSSS.')
$hatchling = @(
  '....SSSSS...', '...SSSSSSS..', '...SESSSES..', '...SSSSSSS..', '.W..SSSSS.W.', '.WW.WSSW.WW.', '.WWWWWWWWWW.',
  'WWWWDWWWWWWW', 'WWWWWWWWDWWW', 'WWDWWWWWWWWW', '.WWWWWWDWWW.', '..WWWWWWWW..')
$shell = @(
  '....KKKKKKKK....', '..KKOOHHHHOOKK..', '.KOOHHDOODHHOOK.', 'KOOHDOOHHOODOOOK', 'KODDOOODDOOODDOK', 'KOOOOOOOOOOOOOOK', '.KKKKKKKKKKKKKK.')
# One color: the shell pattern and the eye are cut out
$flat = $turtle | ForEach-Object { $_ -replace '[DHE]', '.' -replace '[KOS]', 'M' }

$ember = @{ K='#6B3414'; O='#E8742A'; H='#F2A65A'; D='#B8501A'; S='#C99A62'; E='#1A0D05' }
function Merge([hashtable]$changes) { $all = $ember.Clone(); foreach ($k in $changes.Keys) { $all[$k] = $changes[$k] }; return $all }

$icons = @(
  @{ file='retro2004';     rows=$turtle;    tile='#0F1722'; colors=(Merge @{ K='#1B3A6B'; O='#3F86E8'; H='#8FC0FF'; D='#2460B8'; S='#D9B98A' }) }
  @{ file='retro2017';     rows=$turtle;    tile='#101A12'; colors=(Merge @{ K='#1F4A2A'; O='#4FA85A'; H='#A5DB8C'; D='#2F7A3F'; S='#D9C48A' }) }
  @{ file='minimal-dark';  rows=$flat;      tile=$null;     colors=@{ M='#FFFFFF' } }
  @{ file='minimal-light'; rows=$flat;      tile=$null;     colors=@{ M='#1A0D05' } }
  @{ file='kit';           rows=$sleepy;    tile='#1A1D38'; colors=(Merge @{ Z='#C9D2FF' }) }
  @{ file='pixelated';     rows=$hatchling; tile='#3B2418'; colors=(Merge @{ W='#F6EBDD'; D='#E8742A'; S='#8FBF6A' }) }
  @{ file='momo';          rows=$shell;     tile='#F2A65A'; colors=$ember }
)

function New-Tile([int]$size, [string]$color) {
  $r = [int]($size * 0.22) * 2
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.AddArc(0, 0, $r, $r, 180, 90); $p.AddArc($size - $r - 1, 0, $r, $r, 270, 90)
  $p.AddArc($size - $r - 1, $size - $r - 1, $r, $r, 0, 90); $p.AddArc(0, $size - $r - 1, $r, $r, 90, 90)
  $p.CloseFigure()
  return $p
}

# Drawn at 4x and scaled down, so small sizes keep clean edges
function New-Picture($icon, [int]$size) {
  $big = [math]::Max(512, $size * 4)
  $bmp = New-Object System.Drawing.Bitmap $big, $big, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  if ($icon.tile) {
    $g.SmoothingMode = 'AntiAlias'
    $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml($icon.tile))), (New-Tile $big $icon.tile))
  }
  $g.SmoothingMode = 'None'; $g.PixelOffsetMode = 'Half'
  $w = $icon.rows[0].Length; $h = $icon.rows.Count
  $room = if ($icon.tile) { 0.82 } else { 1.0 }
  $cell = [math]::Floor($big * $room / [math]::Max($w, $h))
  $left = [math]::Floor(($big - $w * $cell) / 2); $top = [math]::Floor(($big - $h * $cell) / 2)
  for ($y = 0; $y -lt $h; $y++) {
    if ($icon.rows[$y].Length -ne $w) { throw "$($icon.file): row $y has the wrong length" }
    for ($x = 0; $x -lt $w; $x++) {
      $c = $icon.colors[[string]$icon.rows[$y][$x]]
      if ($c) { $g.FillRectangle((New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml($c))), $left + $x * $cell, $top + $y * $cell, $cell, $cell) }
    }
  }
  $g.Dispose()
  $small = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $s = [System.Drawing.Graphics]::FromImage($small)
  $s.InterpolationMode = 'HighQualityBicubic'; $s.PixelOffsetMode = 'HighQuality'
  $s.DrawImage($bmp, 0, 0, $size, $size); $s.Dispose(); $bmp.Dispose()
  $ms = New-Object System.IO.MemoryStream
  $small.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); $small.Dispose()
  return ,$ms.ToArray()
}

$sizes = 16, 24, 32, 48, 64, 128, 256
foreach ($icon in $icons) {
  $pngs = @($sizes | ForEach-Object { ,(New-Picture $icon $_) })
  $ms = New-Object System.IO.MemoryStream
  $bw = New-Object System.IO.BinaryWriter $ms
  $bw.Write([uint16]0); $bw.Write([uint16]1); $bw.Write([uint16]$sizes.Count)
  $offset = 6 + 16 * $sizes.Count
  for ($i = 0; $i -lt $sizes.Count; $i++) {
    $dim = if ($sizes[$i] -ge 256) { 0 } else { $sizes[$i] }
    $bw.Write([byte]$dim); $bw.Write([byte]$dim); $bw.Write([uint16]0); $bw.Write([uint16]1); $bw.Write([uint16]32)
    $bw.Write([uint32]$pngs[$i].Length); $bw.Write([uint32]$offset); $offset += $pngs[$i].Length
  }
  foreach ($p in $pngs) { $bw.Write([byte[]]$p) }
  $bw.Flush()
  [IO.File]::WriteAllBytes((Join-Path $out "$($icon.file).ico"), $ms.ToArray())
}
Write-Host "$($icons.Count) icons written to $out"
