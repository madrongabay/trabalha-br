$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
Write-Host 'Abra http://127.0.0.1:8020 no navegador. Ctrl+C encerra o servidor.'
node server.js
