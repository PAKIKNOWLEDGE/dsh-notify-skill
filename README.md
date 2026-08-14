# dsh-notify-skill

English | [中文](README.zh.md)

**Email reminders from your DSH agent when you're away from the computer.**

You start a long-running goal in [DSH](https://github.com/deepseek-ai) (or any AI coding agent), then walk away. When the agent finishes, gets blocked, or needs your decision, it sends an email to your phone mailbox — you see it and come back. One-way ping, no remote control.

## How it works

The skill's instructions (`SKILL.md`) tell the agent to fire `notify.ps1` at key moments:

| Moment | Level |
|---|---|
| Goal completed | `done` |
| Goal blocked / stuck | `block` |
| About to ask the user a decision | `question` |
| Long task milestone | `info` |

`notify.ps1` forwards to `notify.py` (Python `smtplib`, `SMTP_SSL` on port 465), which sends the email. Sends are logged to `notify.log`.

> Why Python, not PowerShell's .NET `SmtpClient`? `.NET SmtpClient` has a known timeout issue on implicit-TLS port 465 (connection succeeds, TLS handshake hangs). Python `smtplib.SMTP_SSL` handles it correctly.

## Install (DSH)

DSH discovers skills from `<dshHome>/skills/<name>/SKILL.md` (default `~/.dsh/skills`). Hot-reloaded by a filesystem watcher — no plugin install, no restart.

```bash
# clone the repo (or download the folder) straight into the skills root:
git clone https://github.com/PAKIKNOWLEDGE/dsh-notify-skill.git "$HOME/.dsh/skills/notify"
```

Or copy the folder manually to `~/.dsh/skills/notify/`. The skill should then appear in the GUI's skill menu / session skill catalog (new sessions pick it up immediately).

## Setup (one-time, ~5 minutes)

The agent will also walk you through this if you just ask it to use the skill.

1. Get an SMTP **authorization code** (not your login password):
   - **QQ Mail**: web QQ Mail → 设置 → 账户 → enable "POP3/SMTP 服务" → generate a 16-char 授权码
   - **163 Mail**: web 163 Mail → 设置 → POP3/SMTP/IMAP/SMTP → enable → create 授权码
2. Copy `config.example.json` to `config.json` and fill it in:
   ```json
   {
     "email": {
       "smtpHost": "",
       "smtpPort": 465,
       "useSsl": true,
       "from": "your-address@qq.com",
       "authCode": "16-char authorization code",
       "to": "recipient@example.com"
     }
   }
   ```
   `smtpHost` may be left empty — it is inferred (`@qq.com` → `smtp.qq.com`, `@163.com` → `smtp.163.com`, port 465 SSL).
3. Test:
   ```powershell
   pwsh -File notify.ps1 -Message "test: reminder system ready" -Level done -Subject "test"
   ```

## Other agents (Claude Code, Codex, ...)

Don't overthink compatibility — modern agents are smart. Just point them at this `SKILL.md` and the scripts and let them wire it up themselves; the instructions already cover configuration guidance, trigger moments, and failure handling.

## Security

- `config.json` (contains your SMTP authorization code) and `notify.log` are **gitignored** — never force-commit them. A leaked authorization code lets anyone send mail as your mailbox.
- The agent is instructed to never print or commit the authorization code.

## License

[MIT](LICENSE)
