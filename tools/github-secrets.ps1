# Puts the daily-readings settings into GitHub for token-furnace-watch, from your own PowerShell window.
# You paste each secret into a hidden prompt; it goes straight into GitHub's encrypted vault
# (repo Settings -> Secrets and variables -> Actions). It is never shown, saved to a file or logged.
# Run:  powershell -ExecutionPolicy Bypass -File C:\Users\DELL\Documents\TokenFurnaceWatch\tools\github-secrets.ps1
# 'Continue': Windows PowerShell 5.1 turns a native tool's stderr into a fatal error under 'Stop'; exit codes are checked instead
$ErrorActionPreference = 'Continue'
$gh = 'C:\Program Files\GitHub CLI\gh.exe'
$repo = 'Charles0xhorizonxyz/token-furnace-watch'
$api = 'https://furnace-watch-push.0xhorizon-tools.workers.dev'
if (-not (Test-Path $gh)) { Write-Host 'GitHub CLI not found. Install it first: winget install --id GitHub.cli'; exit 1 }

# 1. Sign in to GitHub once (opens the browser), unless already signed in
$null = & $gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Host 'Signing in to GitHub: follow the steps (choose GitHub.com, HTTPS, browser).'
  & $gh auth login --hostname github.com --git-protocol https --web
  if ($LASTEXITCODE -ne 0) { Write-Host 'Sign-in did not finish; nothing was changed.'; exit 1 }
}

# 2. The two secrets, pasted into hidden prompts and handed straight to GitHub
foreach ($name in 'VAPID_PRIVATE', 'PUSH_ADMIN_TOKEN') {
  $s = Read-Host -AsSecureString "Paste $name (nothing will show), then press Enter"
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { $v = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b).Trim() } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
  if ($v.Length -lt 40 -or $v -notmatch '^[A-Za-z0-9_-]+$') { Write-Host "$name doesn't look right (expected a long string of letters, digits, - and _). Nothing set for it; run the script again."; exit 1 }
  & $gh secret set $name --repo $repo --body $v   # passed directly: piping would add a line break to the secret
  $v = $null
  if ($LASTEXITCODE -ne 0) { Write-Host "Could not set $name."; exit 1 }
}

# 3. The helper's address (not a secret)
& $gh variable set PUSH_API --repo $repo --body $api
if ($LASTEXITCODE -ne 0) { Write-Host 'Could not set PUSH_API.'; exit 1 }

Write-Host ''
Write-Host 'Done. GitHub now holds VAPID_PRIVATE and PUSH_ADMIN_TOKEN (secrets) and PUSH_API (variable).'
Write-Host 'Close this window, and tell Claude it is done.'
