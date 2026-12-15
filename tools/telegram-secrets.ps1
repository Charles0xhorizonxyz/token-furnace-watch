# Puts the Telegram settings for the daily post into GitHub for token-furnace-watch, from your own PowerShell window.
# The bot token is pasted into a hidden prompt, checked with Telegram, and handed straight to GitHub's encrypted vault
# (repo Settings -> Secrets and variables -> Actions). It is never shown, saved to a file or logged.
# Run:  powershell -ExecutionPolicy Bypass -File C:\Users\DELL\Documents\TokenFurnaceWatch\tools\telegram-secrets.ps1
# 'Continue': Windows PowerShell 5.1 turns a native tool's stderr into a fatal error under 'Stop'; exit codes are checked instead
$ErrorActionPreference = 'Continue'
$gh = 'C:\Program Files\GitHub CLI\gh.exe'
$repo = 'Charles0xhorizonxyz/token-furnace-watch'
if (-not (Test-Path $gh)) { Write-Host 'GitHub CLI not found. Install it first: winget install --id GitHub.cli'; exit 1 }
$null = & $gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Host 'Signing in to GitHub: follow the steps (choose GitHub.com, HTTPS, browser).'
  & $gh auth login --hostname github.com --git-protocol https --web
  if ($LASTEXITCODE -ne 0) { Write-Host 'Sign-in did not finish; nothing was changed.'; exit 1 }
}

# 1. The group and the Daily burns topic (not secrets), asked first: the token step below empties the clipboard
$group = (Read-Host 'Group link or name (e.g. https://t.me/tokenfurnace or @tokenfurnace)').Trim()
$group = '@' + ($group -replace '^(https?://)?(t\.me/|telegram\.me/)?@?', '' -replace '/.*$', '')
$topic = (Read-Host 'Daily burns topic: its link (right-click the topic -> Copy link, then Ctrl+V here) or just its number').Trim()
if ($topic -notmatch '(^|/)(\d+)/?$') { Write-Host "That isn't a topic link or number (like https://t.me/tokenfurnace/7, or 7). Nothing was changed."; exit 1 }
$thread = $Matches[2]

# 2. The bot token from @BotFather, read from the clipboard (pasting into a hidden prompt keeps only one character in
#    Windows PowerShell), then the clipboard is emptied. Checked with Telegram before it is stored.
# A hidden prompt: if the token is pasted here by mistake, it still never shows on screen (the clipboard is what is read).
$null = Read-Host -AsSecureString 'In Telegram, copy the bot token from @BotFather (select it, Ctrl+C). Do not paste it here: just press Enter'
$token = ((Get-Clipboard -Raw) -as [string])
if ($token) { $token = $token.Trim() }
Set-Clipboard -Value ' '   # empties the clipboard, so the token isn't left there
if ($token -notmatch '^\d{6,}:[A-Za-z0-9_-]{30,}$') { Write-Host "The clipboard doesn't hold a bot token (numbers, a colon, then a long code). Copy just the token and run this again. Nothing was changed."; exit 1 }
try { $me = Invoke-RestMethod -Uri "https://api.telegram.org/bot$token/getMe" -TimeoutSec 20 }
catch { Write-Host 'Telegram did not accept this token (copy it again from @BotFather). Nothing was changed.'; exit 1 }
Write-Host ("Token works: it belongs to @" + $me.result.username)

# 3. Can the bot see the group, and is it an admin there?
try {
  $m = Invoke-RestMethod -Uri ("https://api.telegram.org/bot$token/getChatMember?chat_id=" + [uri]::EscapeDataString($group) + "&user_id=" + $me.result.id) -TimeoutSec 20
  if ($m.result.status -ne 'administrator') { Write-Host "The bot is in $group but not an admin yet: Group -> Edit -> Administrators -> Add Admin. Nothing was changed."; exit 1 }
} catch { Write-Host "The bot can't see $group. Is the group public with that name, and is the bot added as an admin? Nothing was changed."; exit 1 }
Write-Host "The bot is an admin in $group."

# 4. Into GitHub
& $gh secret set TELEGRAM_BOT_TOKEN --repo $repo --body $token   # passed directly: piping would add a line break
$token = $null
if ($LASTEXITCODE -ne 0) { Write-Host 'Could not set TELEGRAM_BOT_TOKEN.'; exit 1 }
& $gh variable set TELEGRAM_CHAT --repo $repo --body $group
if ($LASTEXITCODE -ne 0) { Write-Host 'Could not set TELEGRAM_CHAT.'; exit 1 }
& $gh variable set TELEGRAM_THREAD --repo $repo --body $thread
if ($LASTEXITCODE -ne 0) { Write-Host 'Could not set TELEGRAM_THREAD.'; exit 1 }

Write-Host ''
Write-Host "Done. GitHub now holds TELEGRAM_BOT_TOKEN (secret), TELEGRAM_CHAT = $group and TELEGRAM_THREAD = $thread (variables)."
Write-Host 'Close this window, and tell Claude it is done.'
