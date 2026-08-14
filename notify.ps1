# notify.ps1 — DSH notify skill entry (forwards to notify.py which sends the email)
#
# Usage:
#   pwsh -File notify.ps1 -Message "goal completed" -Level done
#   pwsh -File notify.ps1 -Message "need your decision: xxx" -Level question -Subject "Decision needed"
#
# Level prefixes: info=通知 / done=OK / warn=WARN / block=BLOCKED / question=ASK
# Config: config.json next to this script (copy from config.example.json and fill in).
# Sending is done by notify.py (Python smtplib) — .NET SmtpClient has a known
# timeout issue on implicit-TLS port 465, so do not switch back.

param(
    [Parameter(Mandatory = $true)][string]$Message,
    [string]$Subject = "",
    [ValidateSet("info", "done", "warn", "block", "question")][string]$Level = "info"
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$env:PYTHONIOENCODING = "utf-8"

& python (Join-Path $scriptDir "notify.py") -m $Message -s $Subject -l $Level
exit $LASTEXITCODE
