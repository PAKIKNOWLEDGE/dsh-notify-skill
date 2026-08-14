#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""notify.py — send an email notification via SMTP (Python smtplib).

Usage:
    python notify.py -m "goal completed" -l done
    python notify.py -m "need your decision: xxx" -l question -s "Decision needed"

Level prefixes: info / done / warn / block / question.
Config: config.json next to this script (copy from config.example.json and fill in).
"""
import argparse
import datetime
import json
import os
import smtplib
import ssl
import sys
from email.header import Header
from email.mime.text import MIMEText
from email.utils import formataddr

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_PATH = os.path.join(SCRIPT_DIR, "config.json")
LOG_PATH = os.path.join(SCRIPT_DIR, "notify.log")

PREFIX = {
    "info": "[DSH]",
    "done": "[DSH OK]",
    "warn": "[DSH WARN]",
    "block": "[DSH BLOCKED]",
    "question": "[DSH ASK]",
}


def main() -> int:
    parser = argparse.ArgumentParser(description="DSH email reminder")
    parser.add_argument("-m", "--message", required=True, help="notification body")
    parser.add_argument("-s", "--subject", default="", help="email subject (optional)")
    parser.add_argument(
        "-l", "--level", default="info",
        choices=["info", "done", "warn", "block", "question"],
        help="notification level",
    )
    args = parser.parse_args()

    if not os.path.exists(CONFIG_PATH):
        print(f"config file missing: {CONFIG_PATH} (copy config.example.json to config.json and fill it in)", file=sys.stderr)
        return 2

    with open(CONFIG_PATH, encoding="utf-8") as f:
        email = json.load(f).get("email", {})

    from_addr = (email.get("from") or "").strip()
    auth = (email.get("authCode") or "").strip()
    to_addr = (email.get("to") or "").strip()
    if not (from_addr and auth and to_addr):
        print("config.json email section incomplete (from / authCode / to are required)", file=sys.stderr)
        return 2

    host = (email.get("smtpHost") or "").strip()
    if not host:
        if from_addr.endswith("@qq.com"):
            host = "smtp.qq.com"
        elif from_addr.endswith("@163.com"):
            host = "smtp.163.com"
        else:
            print("cannot infer smtpHost — set it explicitly in config.json (e.g. smtp.qq.com)", file=sys.stderr)
            return 2
    port = int(email.get("smtpPort") or 465)

    prefix = PREFIX[args.level]
    subject = f"{prefix} {args.subject}" if args.subject else f"{prefix} notification"
    body = (
        f"{args.message}\n\n-----\n"
        f"Sent automatically by the DSH agent\n"
        f"Time: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"
    )

    msg = MIMEText(body, "plain", "utf-8")
    msg["Subject"] = Header(subject, "utf-8")
    msg["From"] = formataddr(("DSH Agent", from_addr))
    msg["To"] = to_addr

    context = ssl.create_default_context()
    try:
        with smtplib.SMTP_SSL(host, port, timeout=30, context=context) as smtp:
            smtp.login(from_addr, auth)
            smtp.sendmail(from_addr, [to_addr], msg.as_string())
    except Exception as exc:  # noqa: BLE001 — report and exit; do not retry in a loop
        print(f"email send failed: {exc}", file=sys.stderr)
        return 1

    with open(LOG_PATH, "a", encoding="utf-8") as f:
        f.write(
            f"[{datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] "
            f"OK level={args.level} to={to_addr} subject={subject}\n"
        )
    print(f"email sent: {subject}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
