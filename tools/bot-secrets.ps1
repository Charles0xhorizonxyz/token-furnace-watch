# Puts the daily post's other keys into GitHub for token-furnace-watch, from your own PowerShell window:
#   X (OAuth 2.0: X_CLIENT_ID, X_CLIENT_SECRET, X_REFRESH_TOKEN, plus GH_SECRETS_TOKEN, which lets the morning job save
#   each new refresh token) and the bot's own Alchemy key (ALCHEMY_KEY).
# X: the script gives you X's "Authorize app" link for @tokenfurnaceorg (OAuth 2.0 with PKCE, scopes tweet.read tweet.write
# users.read offline.access), trades the returned code for tokens, and stores the refresh token. The console's own
# "Access Token -> Generate" is not used: its token has DM scopes but no tweet.write, so X refuses posts (403).
# Each key is read from the clipboard (copy it, press Enter here), then the clipboard is emptied. Nothing is shown,
# saved to a file or logged; each goes straight into GitHub's encrypted vault (Settings -> Secrets and variables -> Actions).
# Run:  powershell -ExecutionPolicy Bypass -File C:\Users\DELL\Documents\TokenFurnaceWatch\tools\bot-secrets.ps1
$ErrorActionPreference = 'Continue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$gh = 'C:\Program Files\GitHub CLI\gh.exe'
$repo = 'Charles0xhorizonxyz/token-furnace-watch'
if (-not (Test-Path $gh)) { Write-Host 'GitHub CLI not found. Install it first: winget install --id GitHub.cli'; exit 1 }
$null = & $gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
  & $gh auth login --hostname github.com --git-protocol https --web
  if ($LASTEXITCODE -ne 0) { Write-Host 'Sign-in did not finish; nothing was changed.'; exit 1 }
}

# The clipboard, with retries: right after a copy, the browser or a password manager can hold it for a moment
# ("Requested Clipboard operation did not succeed").
function Get-Clip {
  for ($i = 0; $i -lt 25; $i++) {
    try { $v = ((Get-Clipboard -Raw -ErrorAction Stop) -as [string]); if ($v) { return $v.Trim() } else { return '' } }
    catch { Start-Sleep -Milliseconds 200 }
  }
  Write-Host 'Could not read the clipboard (another program keeps it busy).'; return ''
}
function Set-Clip($text) {
  for ($i = 0; $i -lt 25; $i++) { try { Set-Clipboard -Value $text -ErrorAction Stop; return $true } catch { Start-Sleep -Milliseconds 200 } }
  return $false
}
# One key from the clipboard, three tries. The Enter prompt is hidden, so a key pasted there by mistake never shows.
function Read-ClipKey($label, $pattern) {
  for ($try = 1; $try -le 3; $try++) {
    $null = Read-Host -AsSecureString "Copy the $label (Ctrl+C). Do not paste it here: just press Enter"
    $v = Get-Clip
    if ($v -match $pattern) { $null = Set-Clip ' '; return $v }
    $v = $null
    if ($try -lt 3) { Write-Host "The clipboard doesn't hold the $label. Copy just that value and press Enter again ($try of 3)." }
  }
  $null = Set-Clip ' '
  Write-Host "The clipboard didn't hold the $label. Nothing more was changed; run this again."; exit 1
}
function Set-Secret($name, $value) {
  & $gh secret set $name --repo $repo --body $value   # passed directly: piping would add a line break
  if ($LASTEXITCODE -ne 0) { Write-Host "Could not set $name."; exit 1 }
}

$which = (Read-Host 'What do you want to store? 1 = the X keys, 2 = the bot''s Alchemy key, 3 = both').Trim()
if ($which -notin '1','2','3') { Write-Host 'Type 1, 2 or 3. Nothing was changed.'; exit 1 }

if ($which -in '1','3') {
  # The GitHub token that lets the morning job save each new X refresh token (asked once; kept if already there).
  $have = (& $gh secret list --repo $repo --json name -q '.[].name' 2>$null) -contains 'GH_SECRETS_TOKEN'
  $again = if ($have) { (Read-Host 'GH_SECRETS_TOKEN is already stored. Replace it? y/N').Trim() } else { 'y' }
  if ($again -eq 'y') {
    Write-Host 'GitHub token: github.com -> Settings -> Developer settings -> Fine-grained tokens -> Generate new token.'
    Write-Host '  Name: Token Furnace X refresh. Expiration: 1 year. Repository access: Only select repositories -> token-furnace-watch.'
    Write-Host '  Permissions -> Repository -> Secrets: Read and write. Nothing else. Generate, then copy it.'
    $g = Read-ClipKey 'GitHub token (starts with github_pat_)' '^github_pat_[A-Za-z0-9_]{40,120}$'
    try { $null = Invoke-RestMethod -Uri "https://api.github.com/repos/$repo/actions/secrets/public-key" -Headers @{ Authorization = "Bearer $g"; 'User-Agent' = 'token-furnace' } -TimeoutSec 20; $ok = $true } catch { $ok = $false }
    if (-not $ok) { $g = $null; Write-Host 'That token cannot read this repo''s secrets (check: only token-furnace-watch, Secrets: Read and write). Nothing was changed.'; exit 1 }
    Set-Secret 'GH_SECRETS_TOKEN' $g; $g = $null
    Write-Host 'GH_SECRETS_TOKEN works and is stored.'
  }

  Write-Host 'X: console.x.com -> Apps -> Token Furnace daily post -> Keys and tokens: the OAuth 2.0 Client ID and Client Secret.'
  Write-Host '   (No "Access Token -> Generate": that one cannot post. This script asks X for a posting token instead.)'
  $cid  = Read-ClipKey 'OAuth 2.0 Client ID'     '^[A-Za-z0-9_-]{16,80}$'
  $csec = Read-ClipKey 'OAuth 2.0 Client Secret' '^[A-Za-z0-9_-]{24,120}$'
  # Sign-in with PKCE: X shows "Authorize app" to the account signed in, then sends the browser to the callback
  # (https://tokenfurnace.org) with a one-time code in the address. The code is useless without $verifier, kept here.
  $b64u = { param($b) [Convert]::ToBase64String($b).TrimEnd('=').Replace('+','-').Replace('/','_') }
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $vb = New-Object byte[] 48; $rng.GetBytes($vb); $verifier = & $b64u $vb
  $sb = New-Object byte[] 16; $rng.GetBytes($sb); $state = & $b64u $sb
  $challenge = & $b64u ([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::ASCII.GetBytes($verifier)))
  $redirect = 'https://tokenfurnace.org'
  $scope = 'tweet.read tweet.write users.read offline.access'
  $url = 'https://x.com/i/oauth2/authorize?response_type=code&client_id=' + [Uri]::EscapeDataString($cid) +
    '&redirect_uri=' + [Uri]::EscapeDataString($redirect) + '&scope=' + [Uri]::EscapeDataString($scope) +
    '&state=' + $state + '&code_challenge=' + $challenge + '&code_challenge_method=S256'
  if (-not (Set-Clip $url)) { Write-Host 'Could not put the link in the clipboard; here it is (it holds no secret):'; Write-Host $url }
  Write-Host ''
  Write-Host 'The X sign-in link is now in your clipboard (it holds no secret).'
  Write-Host '  1. In the Chrome where X is signed in as @tokenfurnaceorg (not 0xHorizon), open a new tab, paste it in the'
  Write-Host '     address bar (Ctrl+V) and press Enter.'
  Write-Host '  2. X shows "Token Furnace daily post wants to access your X account". Click "Authorize app".'
  Write-Host '  3. X then opens tokenfurnace.org with a long address containing ?state=...&code=... Copy that address'
  Write-Host '     (click the address bar, Ctrl+A, Ctrl+C) and come straight back here: the code works for about 30 seconds.'
  Write-Host '  If X shows an error instead, tell Claude what it says.'
  $back = $null
  for ($try = 1; $try -le 3 -and -not $back; $try++) {
    $null = Read-Host -AsSecureString 'Copy the tokenfurnace.org address X opened (Ctrl+C). Do not paste it here: just press Enter'
    $v = Get-Clip
    if ($v -match '^https://(www\.)?tokenfurnace\.org/?\?.*code=') { $back = $v; $null = Set-Clip ' ' }
    else {
      $host_ = if ($v -match '^https?://([^/?#]+)') { $Matches[1] } else { 'not an address' }
      Write-Host "That was $host_, not the tokenfurnace.org address with ?state=...&code= in it. Try again ($try of 3)."
    }
  }
  if (-not $back) { Write-Host 'No sign-in address came back. Nothing was changed; run this again when ready.'; exit 1 }
  $q = @{}; foreach ($p in ($back -replace '^[^?]*\?','' -replace '#.*$','').Split('&')) { $kv = $p.Split('=',2); if ($kv.Count -eq 2) { $q[$kv[0]] = [Uri]::UnescapeDataString($kv[1]) } }
  if ($q['state'] -ne $state) { Write-Host 'That address is not from this sign-in (state differs). Run this again. Nothing was changed.'; exit 1 }
  $why = $null
  $basic = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("$($cid):$($csec)"))
  try {
    $r = Invoke-RestMethod -Method Post -Uri 'https://api.x.com/2/oauth2/token' -Headers @{ Authorization = "Basic $basic" } -ContentType 'application/x-www-form-urlencoded' -Body @{ grant_type = 'authorization_code'; code = $q['code']; redirect_uri = $redirect; code_verifier = $verifier; client_id = $cid } -TimeoutSec 20
  } catch { $r = $null; $why = $_.ErrorDetails.Message }
  $basic = $null; $verifier = $null
  if (-not $r -or -not $r.access_token) {
    $cid = $null; $csec = $null
    Write-Host 'X did not give a token (the code may have expired: it lasts about 30 seconds). Run this again. Nothing was changed.'
    if ($why) { Write-Host "X said: $(($why | ConvertFrom-Json -ErrorAction SilentlyContinue).error_description)" }
    exit 1
  }
  if (-not $r.refresh_token -or ($r.scope -notmatch 'tweet\.write')) { Write-Host "X gave a token without posting or offline access (scopes: $($r.scope)). Nothing was changed."; exit 1 }
  # Which account did we get? The token must be @tokenfurnaceorg's (users/me is one small read, a fraction of a cent).
  try { $me = Invoke-RestMethod -Uri 'https://api.x.com/2/users/me' -Headers @{ Authorization = "Bearer $($r.access_token)" } -TimeoutSec 20 } catch { $me = $null }
  if ($me -and $me.data.username -and $me.data.username -ne 'tokenfurnaceorg') { Write-Host "This sign-in was @$($me.data.username), not @tokenfurnaceorg. Switch accounts in the browser and run this again. Nothing was changed."; exit 1 }
  Set-Secret 'X_CLIENT_ID' $cid; Set-Secret 'X_CLIENT_SECRET' $csec; Set-Secret 'X_REFRESH_TOKEN' $r.refresh_token
  Write-Host "X works and is stored: posting token for @tokenfurnaceorg (scopes: $($r.scope))."
  $cid = $null; $csec = $null; $r = $null
  Write-Host 'You can close the tokenfurnace.org tab X opened.'
}

if ($which -in '2','3') {
  Write-Host "The bot's Alchemy key: a separate free app (e.g. 'Token Furnace bot') with the same networks as yours, not your personal key."
  $a = Read-ClipKey 'bot''s Alchemy API key' '^[A-Za-z0-9_-]{20,64}$'
  try { $r = Invoke-RestMethod -Method Post -Uri "https://eth-mainnet.g.alchemy.com/v2/$a" -ContentType 'application/json' -Body '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}' -TimeoutSec 20 }
  catch { $r = $null }
  if (-not $r -or -not $r.result) { $a = $null; Write-Host 'Alchemy did not accept this key on Ethereum (is Ethereum turned on in that app?). Nothing was changed for it.'; exit 1 }
  Set-Secret 'ALCHEMY_KEY' $a; $a = $null
  Write-Host 'The bot''s Alchemy key works and is stored.'
}

Write-Host ''
Write-Host 'Done. Close this window, and tell Claude it is done.'
