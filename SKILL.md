---
name: notify
description: Notify the user by email when they are away from the computer — fire at goal completion, goal blockage, before asking the user a decision, and at long-task milestones.
whenToUse: Use whenever the user should be pinged on their phone — a goal finished, a goal is blocked, you are about to ask the user a question, or a long-running task reached a milestone. Also usable for any message that should bring the user back to the computer.
---

# notify — Email reminders to the user's phone

Sends an email to the user's phone mailbox so they come back to the computer. One-way ping only — no remote control.

## When to fire (mandatory)

| Moment | Level |
|---|---|
| A goal completed | `done` |
| A goal is blocked / stuck | `block` |
| You are about to ask the user a decision (fire BEFORE asking) | `question` |
| A long task hit a milestone | `info` |

Also use it for anything else that needs the user's attention while they are away. Do not let the notify call block your main task — fire it and continue working.

## How to call

The scripts live in this skill's directory (the `resourceBase` path returned when the skill was loaded). Run:

```powershell
pwsh -File "<skill-dir>/notify.ps1" -Message "<content>" -Level <info|done|warn|block|question> -Subject "<short subject>"
```

- `-Message`: the notification body — be specific: what finished, why blocked, or what decision is needed.
- `-Subject`: optional short title; a level prefix is added automatically.
- The user is Chinese — write the message in Chinese.

## Configuration check FIRST (mandatory)

Before your first notify call, verify configuration:

1. Read `<skill-dir>/config.json` (create it by copying `config.example.json` if missing).
2. It must have non-empty `email.from`, `email.authCode`, `email.to`.
3. If missing or incomplete: **do not guess or invent credentials**. Explain to the user (in Chinese) how to obtain an SMTP authorization code:
   - QQ Mail: web QQ Mail → 设置 → 账户 → enable "POP3/SMTP 服务" → generate a 16-char 授权码
   - 163 Mail: web 163 Mail → 设置 → POP3/SMTP/IMAP/SMTP → enable → create 授权码
   Ask the user for the sender address, the authorization code, and the recipient, then write `config.json` accordingly.
4. `smtpHost` may be left empty — it is inferred from the address (`@qq.com` → `smtp.qq.com`, `@163.com` → `smtp.163.com`, port 465 SSL).

## Failure handling

- If sending fails (bad code, network), report the error in the session and continue the main task. Do not retry in a loop.
- Sends are logged to `notify.log` next to the scripts.

## Security

- Never print, paste, or commit the authorization code. `config.json` and `notify.log` are gitignored — never force-include them in a commit.
- This skill works for other agents too (Claude Code, etc.): just point them at this SKILL.md and the scripts; they configure themselves.
