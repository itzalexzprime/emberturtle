#requires -Version 5.1
# Removes the generated build folders in dist\ and reports the space freed.
# Finished installers in dist\out are kept.
$ErrorActionPreference = 'Stop'
$out = Join-Path (Split-Path $PSScriptRoot -Parent) 'dist'
$old = @(if (Test-Path $out) { Get-ChildItem $out -Force | Where-Object { $_.Name -ne 'out' } })
if (-not $old.Count) { Write-Host 'Nothing to clean.'; return }
$mb = [math]::Round((($old | Get-ChildItem -Recurse -File | Measure-Object Length -Sum).Sum) / 1MB)
$old | Remove-Item -Recurse -Force
Write-Host "Removed build folders and freed $mb MB."
