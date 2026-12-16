#requires -Version 5.1
# Removes the generated EmberTurtle build (out\) and reports the space freed.
$ErrorActionPreference = 'Stop'
$out = Join-Path $PSScriptRoot 'out'
if (-not (Test-Path $out)) { Write-Host 'Nothing to clean.'; return }
$mb = [math]::Round(((Get-ChildItem $out -Recurse -File | Measure-Object Length -Sum).Sum) / 1MB)
Remove-Item $out -Recurse -Force
Write-Host "Removed out\ and freed $mb MB."
