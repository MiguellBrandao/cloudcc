# CloudCC installer for Windows (PowerShell).
# Usage: irm https://cloudcc.dev/install.ps1 | iex
$ErrorActionPreference = 'Stop'

function Say($msg, $color = 'Gray') { Write-Host $msg -ForegroundColor $color }
function Fail($msg) { Write-Host "x $msg" -ForegroundColor Red; exit 1 }

Say 'CloudCC - your own cloud for Claude Code' 'DarkYellow'
Say ''

function Get-NodeMajor {
  try { return [int](& node -p "process.versions.node.split('.')[0]") } catch { return 0 }
}

# 1. Node.js 22+
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    Say '-> Node.js not found. Installing Node.js LTS with winget...'
    winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements | Out-Null
    $env:Path = [System.Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [System.Environment]::GetEnvironmentVariable('Path', 'User')
  } else {
    Fail 'Node.js 22+ is required. Install it from https://nodejs.org/en/download and run this again.'
  }
}
$major = Get-NodeMajor
if ($major -lt 22) { Fail "Node.js $(node -v) is too old. CloudCC needs Node.js 22 or newer (https://nodejs.org)." }
Say "OK Node.js $(node -v)" 'Green'

# 2. Claude Code (warning only)
if (Get-Command claude -ErrorAction SilentlyContinue) { Say 'OK Claude Code found' 'Green' }
else { Say "! Claude Code was not found. Install it from https://claude.com/claude-code and run 'claude' once to sign in." 'Yellow' }

# 3. Install CloudCC
Say '-> Installing cloudcc with npm...'
npm install -g cloudcc | Out-Null
if ($LASTEXITCODE -ne 0) { Fail 'npm install -g cloudcc failed.' }
Say 'OK cloudcc installed' 'Green'
Say ''

# 4. Start (opens the browser on the setup page)
cloudcc start
