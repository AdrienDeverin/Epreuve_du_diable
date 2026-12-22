# Installe le déploiement GitHub (Actions + Pages) et le modèle d'issue, puis pousse sur GitHub.
# Utilisation, dans PowerShell depuis ce dossier :  .\installer-github.ps1
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$utf8 = New-Object System.Text.UTF8Encoding($false)

New-Item -ItemType Directory -Force -Path '.github\workflows', '.github\ISSUE_TEMPLATE' | Out-Null

$workflow = @'
# GitHub Actions : à chaque push, on teste et on construit ;
# sur la branche main, on publie l'appli sur GitHub Pages.
name: Tests et déploiement

on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages-${{ github.ref }}
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'
        with:
          path: dist

  deploy:
    needs: build
    if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
'@
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot '.github\workflows\deploy.yml'), ($workflow -replace "`r`n", "`n") + "`n", $utf8)

$issue = @'
---
name: Retour
about: Bug, règle à corriger, équilibrage de l'IA ou idée
labels: retour
---

## Jeu concerné
<!-- Feu tricolore / Hexagone / Moulin / Plus petit nombre unique / Accueil -->

## Type
<!-- Bug, règle à corriger, équilibrage (IA trop forte / trop faible), idée -->

## Ce que j'ai fait


## Ce que j'attendais


## Ce qui s'est passé


## Rapport de partie
<!-- En fin de partie : bouton « Copier le rapport », puis coller ici. -->

## Capture d'écran (facultatif)
'@
[System.IO.File]::WriteAllText((Join-Path $PSScriptRoot '.github\ISSUE_TEMPLATE\retour.md'), ($issue -replace "`r`n", "`n") + "`n", $utf8)

git add -A
git commit -m "Deploiement GitHub Pages et modele d'issue"
git push

Write-Host ""
Write-Host "Pousse. Reste a faire une fois sur GitHub : Settings > Pages > Source : GitHub Actions."
Write-Host "Puis onglet Actions : relancer le workflow si besoin. Adresse : https://adriendeverin.github.io/Epreuve_du_diable/"
