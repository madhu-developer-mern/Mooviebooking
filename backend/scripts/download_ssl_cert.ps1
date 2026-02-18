$ErrorActionPreference = "Stop"

$certsDir = Join-Path $PSScriptRoot "..\\certs"
New-Item -Path $certsDir -ItemType Directory -Force | Out-Null

$target = Join-Path $certsDir "mongodb-ca.pem"
$url = "https://curl.se/ca/cacert.pem"

Invoke-WebRequest -Uri $url -OutFile $target
Write-Output "MongoDB TLS certificate saved: $target"
