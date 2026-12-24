$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$out = Join-Path $root "dist/firefox"

New-Item -ItemType Directory -Path $out -Force | Out-Null

Get-ChildItem -LiteralPath $root -File | Where-Object {
  $_.Name -in @("background.js", "design.js", "devices.js", "devtools.html", "devtools.js", "links.js", "panel.css", "panel.html", "panel.js", "social.js", "unlock.js")
} | Copy-Item -Destination $out
Copy-Item -LiteralPath (Join-Path $root "manifest.firefox.json") -Destination (Join-Path $out "manifest.json")
$iconsOut = Join-Path $out "icons"
New-Item -ItemType Directory -Path $iconsOut -Force | Out-Null
Copy-Item -Path (Join-Path $root "icons/*") -Destination $iconsOut -Recurse -Force
Copy-Item -LiteralPath (Join-Path $root "LICENSE") -Destination $out
$zip = Join-Path $root "dist/AstroDevs-DevTools-Firefox-1.2.0.zip"
if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }
Compress-Archive -Path (Join-Path $out "*") -DestinationPath $zip
Write-Host "Firefox build ready: $out"
Write-Host "AMO upload ZIP ready: $zip"
