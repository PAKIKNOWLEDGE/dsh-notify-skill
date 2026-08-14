# dsh-notify-skill

English | [中文](README.zh.md)

**Email reminders from your DSH agent when you're away from the computer.**

You start a long-running goal in [DSH](https://github.com/deepseek-ai) (or any AI coding agent), then walk away. When the agent finishes, gets blocked, or needs your decision, it sends an email to your phone mailbox — you see it and come back. One-way ping, no remote control.

## Design: teach, don't build the wheel

This is a **pure instructions skill — it ships no implementation code.** No scripts, no OS-specific commands, no assumed runtime. The `SKILL.md` tells the agent:

- **when** to notify (goal done / blocked / before asking you a decision / long-task milestone),
- **what** to write (specific, in your language, short),
- the **config contract** (`config.json`: sender, SMTP authorization code, recipient; auto-inferred hosts for QQ/163 mail),
- how to **guide the user** through getting an SMTP authorization code when the config is missing,
- failure handling and security rules.

The agent then **implements the sender itself** with whatever its environment provides — Python `smtplib`, curl, Node, `mail`, … A minimal SMTP send is ~15 lines. This keeps the skill cross-platform (Windows/Linux/macOS) and future-proof: the model adapts, the skill never mandates a wheel.

## How it works

| Moment | Suggested marker |
|---|---|
| Goal completed | `done` |
| Goal blocked / stuck | `block` |
| About to ask the user a decision | `question` |
| Long task milestone | `info` |

> Knowledge note (Windows): .NET `SmtpClient` has a known hang on implicit-TLS port 465 — prefer Python `smtplib.SMTP_SSL` or curl.

## Install (DSH)

DSH discovers skills from `<dshHome>/skills/<name>/SKILL.md` (default `~/.dsh/skills`). Hot-reloaded by a filesystem watcher — no plugin install, no restart.

```bash
git clone https://github.com/PAKIKNOWLEDGE/dsh-notify-skill.git "$HOME/.dsh/skills/notify"
```

Or copy the folder manually to `~/.dsh/skills/notify/`. The skill then appears in the GUI's skill menu / session skill catalog (new sessions pick it up immediately).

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
3. Test: ask your agent to send a test notification (it will implement the sender itself).

## Other agents (Claude Code, Codex, ...)

No compatibility work needed — modern agents are smart. Point them at `SKILL.md` and the config contract; they implement the sender themselves.

## Security

- `config.json` (contains your SMTP authorization code) and `notify.log` are **gitignored** — never force-commit them. A leaked authorization code lets anyone send mail as your mailbox.
- The skill instructs agents to never print or commit the authorization code.

## License

[MIT](LICENSE)
