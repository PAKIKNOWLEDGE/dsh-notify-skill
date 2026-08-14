# dsh-notify-skill

[English](README.md) | 中文

**你不在电脑前时，agent 用邮件提醒你回来。**

你在 [DSH](https://github.com/deepseek-ai)（或其他 AI 编码 agent）里派一个长任务 goal，然后离开电脑。当 agent 完成、卡住、或需要你决策时，它发一封邮件到你手机邮箱——你看到就回来。单向通知，不做远程指挥。

## 工作原理

skill 的说明（`SKILL.md`）指示 agent 在关键时刻调用 `notify.ps1`：

| 时机 | Level |
|---|---|
| goal 完成 | `done` |
| goal 阻塞/卡住 | `block` |
| 即将向你提问决策时 | `question` |
| 长任务关键节点 | `info` |

`notify.ps1` 转发给 `notify.py`（Python `smtplib`，`SMTP_SSL` 465 端口），发送邮件。发送记录写入 `notify.log`。

> 为什么不用 PowerShell 的 .NET `SmtpClient`？它在 465 隐式 TLS 上有已知超时问题（TCP 通、TLS 握手挂起）。Python `smtplib.SMTP_SSL` 是标准实现，稳定。

## 安装（DSH）

DSH 从 `<dshHome>/skills/<name>/SKILL.md` 发现 skill（默认 `~/.dsh/skills`），文件监视器热加载——**无需装插件、无需重启**。

```bash
# 把仓库（或整个文件夹）克隆进 skills 根目录即可：
git clone https://github.com/PAKIKNOWLEDGE/dsh-notify-skill.git "$HOME/.dsh/skills/notify"
```

也可以手动把文件夹复制到 `~/.dsh/skills/notify/`。之后 GUI 的 skill 菜单/会话 skill 目录里就会出现它（新会话立即生效）。

## 配置（一次性，约 5 分钟）

直接让 agent 用这个 skill，它也会引导你完成。

1. 获取 SMTP **授权码**（不是登录密码）：
   - **QQ 邮箱**：网页版 → 设置 → 账户 → 开启「POP3/SMTP 服务」→ 生成 **16 位授权码**
   - **163 邮箱**：网页版 → 设置 → POP3/SMTP/IMAP/SMTP → 开启 → 新增授权码
2. 复制 `config.example.json` 为 `config.json` 并填写：
   ```json
   {
     "email": {
       "smtpHost": "",
       "smtpPort": 465,
       "useSsl": true,
       "from": "your-address@qq.com",
       "authCode": "16位授权码",
       "to": "recipient@example.com"
     }
   }
   ```
   `smtpHost` 可留空，按地址自动推断（`@qq.com` → `smtp.qq.com`，`@163.com` → `smtp.163.com`，465 SSL）。
3. 测试：
   ```powershell
   pwsh -File notify.ps1 -Message "测试：提醒系统已就绪" -Level done -Subject "测试"
   ```

## 其他 agent（Claude Code、Codex 等）

不用过度考虑兼容性——现在的 agent 很聪明，把这份 `SKILL.md` 和脚本指给它，它自己就会配好。说明里已包含配置引导、触发时机和故障处理。

## 安全

- `config.json`（含你的 SMTP 授权码）和 `notify.log` 已 **gitignore**——绝不要强推入库。授权码泄露等于别人能用你的邮箱发信。
- skill 说明里已要求 agent 绝不打印或提交授权码。

## License

[MIT](LICENSE)
