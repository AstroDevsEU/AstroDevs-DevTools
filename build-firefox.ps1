$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$out = Join-Path $root "dist/firefox"

New-Item -ItemType Directory -Path $out -Force | Out-Null

Get-ChildItem -LiteralPath $root -File | Where-Object {
  $_.Name -in @("background.js", "design.js", "devices.js", "devtools.html", "devtools.js", "links.js", "panel.css", "panel.html", "panel.js", "social.js", "unlock.js")
} | Copy-Item -Destination $out
Copy-Item -LiteralPath (Join-Path $root "manifest.firefox.json") -Destination (Join-Path $out "manifest.json")
Copy-Item -LiteralPath (Join-Path $root "icons") -Destination $out -Recurse
Write-Host "Firefox build ready: $out"
