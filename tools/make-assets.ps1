#requires -Version 5.1
# Generates the EmberTurtle icon set from the pixel-art sprite: PNGs and a multi-size .ico
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root   = Split-Path $PSScriptRoot -Parent
$assets = Join-Path $root 'assets'
New-Item -ItemType Directory -Force $assets | Out-Null

$rows = @(
  '....KKKKKKKK......',
  '..KKOOHHHHOOKK....',
  '.KOOHHDOODHHOOK...',
  'KOOHDOOHHOODOOKSSS',
  'KODDOOODDOOODDKSES',
  'KOOOOOOOOOOOOKKSSS',
  '.KKKKKKKKKKKKKSSS.',
  '..KSSK....KSSK....',
  '..KSSK....KSSK....',
  '..KKKK....KKKK....'
)
$palette = @{
  'K' = '#6B3414'; 'O' = '#E8742A'; 'H' = '#F2A65A'; 'D' = '#B8501A'; 'S' = '#C99A62'; 'E' = '#1A0D05'
}

function Get-Color([string]$hex) { [System.Drawing.ColorTranslator]::FromHtml($hex) }

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

# Master icon: dark rounded tile with the turtle, 256 px
function New-Master([int]$size, [bool]$tile) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.SmoothingMode = 'AntiAlias'
  if ($tile) {
    $path = New-RoundedPath 0 0 $size $size ($size * 0.22)
    $g.FillPath((New-Object System.Drawing.SolidBrush (Get-Color '#17120F')), $path)
    $pen = New-Object System.Drawing.Pen (Get-Color '#3A2C22'), ([float]($size / 128))
    $inset = $size / 256
    $path2 = New-RoundedPath $inset $inset ($size - 2 * $inset) ($size - 2 * $inset) ($size * 0.22)
    $g.DrawPath($pen, $path2)
  }
  $g.SmoothingMode = 'None'
  $g.PixelOffsetMode = 'Half'
  $cell = [math]::Floor($size * 0.84 / 18)
  $sw = 18 * $cell
  $sh = 10 * $cell
  $ox = [math]::Floor(($size - $sw) / 2)
  $oy = [math]::Floor(($size - $sh) / 2) + [math]::Floor($cell / 2)
  for ($y = 0; $y -lt $rows.Count; $y++) {
    $line = $rows[$y]
    for ($x = 0; $x -lt $line.Length; $x++) {
      $ch = [string]$line[$x]
      if ($palette.ContainsKey($ch)) {
        $b = New-Object System.Drawing.SolidBrush (Get-Color $palette[$ch])
        $g.FillRectangle($b, $ox + $x * $cell, $oy + $y * $cell, $cell, $cell)
      }
    }
  }
  $g.Dispose()
  return $bmp
}

function Resize-Bitmap($src, [int]$size) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.PixelOffsetMode = 'HighQuality'
  $g.SmoothingMode = 'HighQuality'
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.DrawImage($src, 0, 0, $size, $size)
  $g.Dispose()
  return $bmp
}

function Get-PngBytes($bmp) {
  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  return ,$ms.ToArray()
}

$master = New-Master 512 $true
$sizes = 16, 24, 32, 48, 64, 128, 256
$pngs = @{}
foreach ($s in $sizes) {
  $b = Resize-Bitmap $master $s
  $pngs[$s] = Get-PngBytes $b
  [IO.File]::WriteAllBytes((Join-Path $assets "icon-$s.png"), $pngs[$s])
  $b.Dispose()
}
[IO.File]::WriteAllBytes((Join-Path $assets 'icon-512.png'), (Get-PngBytes $master))

# Multi-size .ico with PNG-compressed entries
$ms = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter $ms
$bw.Write([uint16]0); $bw.Write([uint16]1); $bw.Write([uint16]$sizes.Count)
$offset = 6 + 16 * $sizes.Count
foreach ($s in $sizes) {
  $len = $pngs[$s].Length
  $dim = if ($s -ge 256) { 0 } else { $s }
  $bw.Write([byte]$dim); $bw.Write([byte]$dim); $bw.Write([byte]0); $bw.Write([byte]0)
  $bw.Write([uint16]1); $bw.Write([uint16]32)
  $bw.Write([uint32]$len); $bw.Write([uint32]$offset)
  $offset += $len
}
foreach ($s in $sizes) { $bw.Write($pngs[$s]) }
$bw.Flush()
[IO.File]::WriteAllBytes((Join-Path $assets 'emberturtle.ico'), $ms.ToArray())

# Transparent sprite for docs (no tile)
$sprite = New-Master 512 $false
[IO.File]::WriteAllBytes((Join-Path $assets 'turtle.png'), (Get-PngBytes $sprite))

Write-Host "Assets written to $assets"
