# Relie ce dossier a un projet GitLab et pousse le code.
# Utilisation (dans PowerShell, depuis ce dossier) :
#   .\lier-gitlab.ps1 https://gitlab.com/TON_PSEUDO/epreuves.git
# Si le projet n'existe pas encore sur gitlab.com, le premier push le cree (en prive).
param([Parameter(Mandatory = $true)][string]$Url)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Write-Error "Git n'est pas installe : https://git-scm.com/download/win"
}

if (-not (Test-Path .git)) { git init -b main | Out-Null }
git add -A
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) { git commit -m "Lot 1 : 4 jeux, IA, CI GitLab Pages" }

if (git remote | Select-String -Quiet '^origin$') { git remote set-url origin $Url } else { git remote add origin $Url }
git push -u origin main

Write-Host ""
Write-Host "Code pousse. Dans GitLab : Build > Pipelines pour suivre la CI, puis Deploy > Pages pour l'adresse de l'appli."
