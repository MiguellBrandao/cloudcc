# CloudCC installer for Windows (PowerShell).
# Usage: irm https://cloudcc.dev/install.ps1 | iex
# Language: $env:CLOUDCC_LANG, then the Windows culture (Get-Culture, then Get-UICulture), like the cloudcc CLI.
# $env:CLOUDCC_INSTALL_DRY_RUN = '1' prints the chosen language and every message, then stops without installing.
# This file stays ASCII: the messages below use \u escapes, so Windows PowerShell 5.1 reads them the same way
# whatever encoding it assumes for the download.
$ErrorActionPreference = 'Stop'

function Say($msg, $color = 'Gray') { Write-Host $msg -ForegroundColor $color }
function Fail($msg) { Write-Host "x $msg" -ForegroundColor Red; exit 1 }

# Maps a culture such as pt-BR, zh-Hant-TW or in-ID to one of the 11 supported languages.
function ConvertTo-CcLang([string]$raw) {
  if (-not $raw) { return $null }
  $tag = (($raw.Trim() -split '[.@]')[0]) -replace '_', '-'
  if (-not $tag -or $tag -match '^(c|posix)$') { return $null }
  $parts = $tag.ToLowerInvariant().Split('-')
  $base = $parts[0]
  if ($base -eq 'pt') { if ($parts -contains 'br') { return 'pt-BR' } else { return 'pt-PT' } }
  if ($base -eq 'zh') { return 'zh-TW' }
  if ($base -eq 'in' -or $base -eq 'id') { return 'id' }
  if (@('es', 'fr', 'de', 'it', 'ja', 'ko') -contains $base) { return $base }
  return 'en'
}

function Get-CcLang {
  $sources = @($env:CLOUDCC_LANG)
  try { $sources += (Get-Culture).Name } catch {}
  try { $sources += (Get-UICulture).Name } catch {}
  foreach ($s in $sources) {
    $l = ConvertTo-CcLang $s
    if ($l) { return $l }
  }
  return 'en'
}

$messages = @'
{
 "en": {
  "tagline": "your own cloud for Claude Code",
  "winget": "Node.js not found. Installing Node.js LTS with winget...",
  "nodeRequired": "Node.js 22+ is required. Install it from https://nodejs.org/en/download and run this again.",
  "tooOld": "Node.js {0} is too old. CloudCC needs Node.js 22 or newer (https://nodejs.org).",
  "claudeOk": "Claude Code found",
  "claudeMissing": "Claude Code was not found. Install it from https://claude.com/claude-code and run \"claude\" once to sign in.",
  "installing": "Installing cloudcc with npm...",
  "npmFailed": "npm install -g cloudcc failed.",
  "installed": "cloudcc installed"
 },
 "pt-PT": {
  "tagline": "a tua pr\u00f3pria cloud para o Claude Code",
  "winget": "O Node.js n\u00e3o foi encontrado. A instalar o Node.js LTS com o winget...",
  "nodeRequired": "\u00c9 preciso o Node.js 22 ou mais recente. Instala-o a partir de https://nodejs.org/en/download e corre isto outra vez.",
  "tooOld": "O Node.js {0} \u00e9 demasiado antigo. O CloudCC precisa do Node.js 22 ou mais recente (https://nodejs.org).",
  "claudeOk": "Claude Code encontrado",
  "claudeMissing": "O Claude Code n\u00e3o foi encontrado. Instala-o a partir de https://claude.com/claude-code e corre \"claude\" uma vez para iniciar sess\u00e3o.",
  "installing": "A instalar o cloudcc com o npm...",
  "npmFailed": "npm install -g cloudcc falhou.",
  "installed": "cloudcc instalado"
 },
 "pt-BR": {
  "tagline": "sua pr\u00f3pria nuvem para o Claude Code",
  "winget": "O Node.js n\u00e3o foi encontrado. Instalando o Node.js LTS com o winget...",
  "nodeRequired": "\u00c9 necess\u00e1rio o Node.js 22 ou mais recente. Instale em https://nodejs.org/en/download e rode de novo.",
  "tooOld": "O Node.js {0} \u00e9 antigo demais. O CloudCC precisa do Node.js 22 ou mais recente (https://nodejs.org).",
  "claudeOk": "Claude Code encontrado",
  "claudeMissing": "O Claude Code n\u00e3o foi encontrado. Instale em https://claude.com/claude-code e rode \"claude\" uma vez para fazer login.",
  "installing": "Instalando o cloudcc com o npm...",
  "npmFailed": "npm install -g cloudcc falhou.",
  "installed": "cloudcc instalado"
 },
 "es": {
  "tagline": "tu propia nube para Claude Code",
  "winget": "No se ha encontrado Node.js. Instalando Node.js LTS con winget...",
  "nodeRequired": "Se necesita Node.js 22 o posterior. Inst\u00e1lalo desde https://nodejs.org/en/download y vuelve a ejecutar esto.",
  "tooOld": "Node.js {0} es demasiado antiguo. CloudCC necesita Node.js 22 o posterior (https://nodejs.org).",
  "claudeOk": "Claude Code encontrado",
  "claudeMissing": "No se ha encontrado Claude Code. Inst\u00e1lalo desde https://claude.com/claude-code y ejecuta \"claude\" una vez para iniciar sesi\u00f3n.",
  "installing": "Instalando cloudcc con npm...",
  "npmFailed": "npm install -g cloudcc ha fallado.",
  "installed": "cloudcc instalado"
 },
 "fr": {
  "tagline": "votre propre cloud pour Claude Code",
  "winget": "Node.js est introuvable. Installation de Node.js LTS avec winget...",
  "nodeRequired": "Node.js 22 ou plus r\u00e9cent est requis. Installez-le depuis https://nodejs.org/en/download puis relancez cette commande.",
  "tooOld": "Node.js {0} est trop ancien. CloudCC n\u00e9cessite Node.js 22 ou plus r\u00e9cent (https://nodejs.org).",
  "claudeOk": "Claude Code trouv\u00e9",
  "claudeMissing": "Claude Code est introuvable. Installez-le depuis https://claude.com/claude-code et lancez \"claude\" une fois pour vous connecter.",
  "installing": "Installation de cloudcc avec npm...",
  "npmFailed": "npm install -g cloudcc a \u00e9chou\u00e9.",
  "installed": "cloudcc install\u00e9"
 },
 "de": {
  "tagline": "deine eigene Cloud f\u00fcr Claude Code",
  "winget": "Node.js wurde nicht gefunden. Node.js LTS wird mit winget installiert...",
  "nodeRequired": "Node.js 22 oder neuer wird ben\u00f6tigt. Installiere es von https://nodejs.org/en/download und f\u00fchre den Befehl erneut aus.",
  "tooOld": "Node.js {0} ist zu alt. CloudCC braucht Node.js 22 oder neuer (https://nodejs.org).",
  "claudeOk": "Claude Code gefunden",
  "claudeMissing": "Claude Code wurde nicht gefunden. Installiere es von https://claude.com/claude-code und f\u00fchre einmal \"claude\" aus, um dich anzumelden.",
  "installing": "cloudcc wird mit npm installiert...",
  "npmFailed": "npm install -g cloudcc ist fehlgeschlagen.",
  "installed": "cloudcc installiert"
 },
 "it": {
  "tagline": "il tuo cloud personale per Claude Code",
  "winget": "Node.js non trovato. Installo Node.js LTS con winget...",
  "nodeRequired": "Serve Node.js 22 o successivo. Installalo da https://nodejs.org/en/download e riesegui il comando.",
  "tooOld": "Node.js {0} \u00e8 troppo vecchio. CloudCC richiede Node.js 22 o successivo (https://nodejs.org).",
  "claudeOk": "Claude Code trovato",
  "claudeMissing": "Claude Code non trovato. Installalo da https://claude.com/claude-code ed esegui \"claude\" una volta per accedere.",
  "installing": "Installo cloudcc con npm...",
  "npmFailed": "npm install -g cloudcc non \u00e8 riuscito.",
  "installed": "cloudcc installato"
 },
 "ja": {
  "tagline": "Claude Code \u306e\u305f\u3081\u306e\u3001\u3042\u306a\u305f\u5c02\u7528\u306e\u30af\u30e9\u30a6\u30c9",
  "winget": "Node.js \u304c\u898b\u3064\u304b\u308a\u307e\u305b\u3093\u3002winget \u3067 Node.js LTS \u3092\u30a4\u30f3\u30b9\u30c8\u30fc\u30eb\u3057\u3066\u3044\u307e\u3059...",
  "nodeRequired": "Node.js 22 \u4ee5\u964d\u304c\u5fc5\u8981\u3067\u3059\u3002https://nodejs.org/en/download \u304b\u3089\u30a4\u30f3\u30b9\u30c8\u30fc\u30eb\u3057\u3066\u3001\u3082\u3046\u4e00\u5ea6\u5b9f\u884c\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
  "tooOld": "Node.js {0} \u306f\u53e4\u3059\u304e\u307e\u3059\u3002CloudCC \u306b\u306f Node.js 22 \u4ee5\u964d\u304c\u5fc5\u8981\u3067\u3059 (https://nodejs.org)\u3002",
  "claudeOk": "Claude Code \u304c\u898b\u3064\u304b\u308a\u307e\u3057\u305f",
  "claudeMissing": "Claude Code \u304c\u898b\u3064\u304b\u308a\u307e\u305b\u3093\u3002https://claude.com/claude-code \u304b\u3089\u30a4\u30f3\u30b9\u30c8\u30fc\u30eb\u3057\u3001\"claude\" \u3092\u4e00\u5ea6\u5b9f\u884c\u3057\u3066\u30b5\u30a4\u30f3\u30a4\u30f3\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
  "installing": "npm \u3067 cloudcc \u3092\u30a4\u30f3\u30b9\u30c8\u30fc\u30eb\u3057\u3066\u3044\u307e\u3059...",
  "npmFailed": "npm install -g cloudcc \u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002",
  "installed": "cloudcc \u3092\u30a4\u30f3\u30b9\u30c8\u30fc\u30eb\u3057\u307e\u3057\u305f"
 },
 "ko": {
  "tagline": "Claude Code\ub97c \uc704\ud55c \ub098\ub9cc\uc758 \ud074\ub77c\uc6b0\ub4dc",
  "winget": "Node.js\ub97c \ucc3e\uc744 \uc218 \uc5c6\uc2b5\ub2c8\ub2e4. winget\uc73c\ub85c Node.js LTS\ub97c \uc124\uce58\ud558\ub294 \uc911...",
  "nodeRequired": "Node.js 22 \uc774\uc0c1\uc774 \ud544\uc694\ud569\ub2c8\ub2e4. https://nodejs.org/en/download \uc5d0\uc11c \uc124\uce58\ud55c \ub2e4\uc74c \ub2e4\uc2dc \uc2e4\ud589\ud558\uc138\uc694.",
  "tooOld": "Node.js {0} \ubc84\uc804\uc740 \ub108\ubb34 \uc624\ub798\ub418\uc5c8\uc2b5\ub2c8\ub2e4. CloudCC\uc5d0\ub294 Node.js 22 \uc774\uc0c1\uc774 \ud544\uc694\ud569\ub2c8\ub2e4 (https://nodejs.org).",
  "claudeOk": "Claude Code \ud655\uc778\ub428",
  "claudeMissing": "Claude Code\ub97c \ucc3e\uc744 \uc218 \uc5c6\uc2b5\ub2c8\ub2e4. https://claude.com/claude-code \uc5d0\uc11c \uc124\uce58\ud55c \ub2e4\uc74c \"claude\"\ub97c \ud55c \ubc88 \uc2e4\ud589\ud574 \ub85c\uadf8\uc778\ud558\uc138\uc694.",
  "installing": "npm\uc73c\ub85c cloudcc \uc124\uce58 \uc911...",
  "npmFailed": "npm install -g cloudcc \uc2e4\ud328.",
  "installed": "cloudcc \uc124\uce58\ub428"
 },
 "zh-TW": {
  "tagline": "\u5c08\u5c6c\u65bc\u4f60\u7684 Claude Code \u96f2\u7aef",
  "winget": "\u627e\u4e0d\u5230 Node.js\u3002\u6b63\u5728\u7528 winget \u5b89\u88dd Node.js LTS...",
  "nodeRequired": "\u9700\u8981 Node.js 22 \u4ee5\u4e0a\u3002\u8acb\u5f9e https://nodejs.org/en/download \u5b89\u88dd\u5f8c\u518d\u57f7\u884c\u4e00\u6b21\u3002",
  "tooOld": "Node.js {0} \u7248\u672c\u592a\u820a\u3002CloudCC \u9700\u8981 Node.js 22 \u4ee5\u4e0a (https://nodejs.org)\u3002",
  "claudeOk": "\u5df2\u627e\u5230 Claude Code",
  "claudeMissing": "\u627e\u4e0d\u5230 Claude Code\u3002\u8acb\u5f9e https://claude.com/claude-code \u5b89\u88dd\uff0c\u4e26\u57f7\u884c\u4e00\u6b21 \"claude\" \u767b\u5165\u3002",
  "installing": "\u6b63\u5728\u7528 npm \u5b89\u88dd cloudcc...",
  "npmFailed": "npm install -g cloudcc \u5931\u6557\u3002",
  "installed": "\u5df2\u5b89\u88dd cloudcc"
 },
 "id": {
  "tagline": "cloud pribadi kamu untuk Claude Code",
  "winget": "Node.js tidak ditemukan. Menginstal Node.js LTS dengan winget...",
  "nodeRequired": "Butuh Node.js 22 atau lebih baru. Instal dari https://nodejs.org/en/download lalu jalankan ini lagi.",
  "tooOld": "Node.js {0} terlalu lama. CloudCC butuh Node.js 22 atau lebih baru (https://nodejs.org).",
  "claudeOk": "Claude Code ditemukan",
  "claudeMissing": "Claude Code tidak ditemukan. Instal dari https://claude.com/claude-code lalu jalankan \"claude\" sekali untuk login.",
  "installing": "Menginstal cloudcc dengan npm...",
  "npmFailed": "npm install -g cloudcc gagal.",
  "installed": "cloudcc terinstal"
 }
}
'@ | ConvertFrom-Json
$lang = Get-CcLang
$M = $messages.$lang
function T($key) { $v = $M.$key; if (-not $v) { $v = $messages.en.$key }; return $v }

$title = 'CloudCC ' + [char]0x00B7 + ' ' + (T 'tagline')

if ($env:CLOUDCC_INSTALL_DRY_RUN -eq '1') {
  Say "lang: $lang"
  foreach ($k in @('tagline', 'winget', 'nodeRequired', 'claudeOk', 'claudeMissing', 'installing', 'npmFailed', 'installed')) { Say "  $(T $k)" }
  Say ('  ' + ((T 'tooOld') -f 'v20.0.0'))
  return
}

Say $title 'DarkYellow'
Say ''

function Get-NodeMajor {
  try { return [int](& node -p "process.versions.node.split('.')[0]") } catch { return 0 }
}

# 1. Node.js 22+
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    Say ('-> ' + (T 'winget'))
    winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements | Out-Null
    $env:Path = [System.Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [System.Environment]::GetEnvironmentVariable('Path', 'User')
  } else {
    Fail (T 'nodeRequired')
  }
}
$major = Get-NodeMajor
if ($major -lt 22) { Fail ((T 'tooOld') -f (node -v)) }
Say "OK Node.js $(node -v)" 'Green'

# 2. Claude Code (warning only)
if (Get-Command claude -ErrorAction SilentlyContinue) { Say ('OK ' + (T 'claudeOk')) 'Green' }
else { Say ('! ' + (T 'claudeMissing')) 'Yellow' }

# 3. Install CloudCC
Say ('-> ' + (T 'installing'))
npm install -g cloudcc | Out-Null
if ($LASTEXITCODE -ne 0) { Fail (T 'npmFailed') }
Say ('OK ' + (T 'installed')) 'Green'
Say ''

# 4. Start (opens the browser on the setup page)
cloudcc start
