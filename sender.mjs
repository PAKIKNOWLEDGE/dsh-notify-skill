#!/usr/bin/env node
// sender.mjs — zero-dependency SMTP sender for dsh-notify-skill.
//
// Uses only Node built-ins: node:tls (implicit TLS, e.g. QQ/163 on port 465)
// or node:net (plain SMTP). Reads config.json next to this file
// (see config.example.json for the shape).
//
// CLI:  node sender.mjs "subject" "body text"
// API:  import { sendMail, loadConfig } from './sender.mjs'

import tls from 'node:tls'
import net from 'node:net'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const CONFIG_PATH = path.join(HERE, 'config.json')

/** Read + validate config.json from this skill's base directory. */
export function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(
      `dsh-notify-skill: ${CONFIG_PATH} not found — copy config.example.json to config.json and fill in email.from / email.authCode / email.to.`,
    )
  }
  let raw
  try {
    raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'))
  } catch (err) {
    throw new Error(`dsh-notify-skill: ${CONFIG_PATH} is not valid JSON (${err.message})`)
  }
  const email = raw && typeof raw === 'object' ? raw.email : undefined
  const from = email?.from
  const authCode = email?.authCode
  const to = email?.to
  if (!from || !authCode || !to) {
    throw new Error('dsh-notify-skill: config.json must set email.from, email.authCode and email.to.')
  }
  return {
    from,
    authCode,
    to,
    host: email.smtpHost || inferHost(from),
    port: email.smtpPort ?? 465,
    useSsl: email.useSsl !== false,
  }
}

/** Infer well-known SMTP hosts from the sender address. */
function inferHost(from) {
  const m = /^[^@]+@([^.@]+)\./.exec(String(from || ''))
  if (!m) return null
  const label = m[1].toLowerCase()
  if (label === 'qq') return 'smtp.qq.com'
  if (label === '163') return 'smtp.163.com'
  return null
}

/**
 * Send one email. Resolves when the server accepts the message (250).
 * @param {{from: string, authCode: string, to: string, host: string, port?: number, useSsl?: boolean, subject: string, text: string}} opts
 */
export async function sendMail(opts) {
  const { from, authCode, to, host, port = 465, useSsl = true, subject, text } = opts
  if (!host) throw new Error('dsh-notify-skill: cannot infer SMTP host — set email.smtpHost in config.json')

  const socket = useSsl
    ? tls.connect({ host, port, servername: host })
    : net.connect({ host, port })
  await new Promise((resolve, reject) => {
    const onError = (err) => reject(err)
    socket.once('error', onError)
    socket.once('connect', () => {
      socket.removeListener('error', onError)
      resolve()
    })
  })

  const reader = createReader(socket)
  const code = async (expectCode) => {
    for (;;) {
      const line = await reader.readLine()
      const match = /^(\d{3})([ -])/.exec(line)
      if (!match) continue // skip junk
      const got = Number(match[1])
      if (match[2] === '-') continue // continuation line
      if (got === expectCode) return line
      throw new Error(`SMTP ${host}: expected ${expectCode}, got "${line}"`)
    }
  }
  const say = (line) => socket.write(line + '\r\n')

  try {
    await code(220) // banner
    say(`EHLO ${host}`)
    await code(250)
    say('AUTH LOGIN')
    await code(334)
    say(Buffer.from(from, 'utf8').toString('base64'))
    await code(334)
    say(Buffer.from(authCode, 'utf8').toString('base64'))
    await code(235) // authenticated
    say(`MAIL FROM:<${from}>`)
    await code(250)
    say(`RCPT TO:<${to}>`)
    await code(250)
    say('DATA')
    await code(354)
    const body =
      `Subject: ${encodeSubject(subject)}\r\n` +
      'Content-Type: text/plain; charset=utf-8\r\n' +
      'Content-Transfer-Encoding: 8bit\r\n' +
      'MIME-Version: 1.0\r\n' +
      '\r\n' +
      text.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..')
    socket.write(body + '\r\n.\r\n')
    await code(250) // accepted
    say('QUIT')
    socket.end()
  } catch (err) {
    socket.destroy()
    throw err
  }
}

/** RFC 2047-encode non-ASCII subjects so Chinese lands intact. */
function encodeSubject(subject) {
  const s = String(subject ?? '')
  return /[^\x20-\x7e]/.test(s) ? `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=` : s
}

/** Line-buffered reader with a queue so multi-line replies are easy to consume. */
function createReader(socket) {
  let buf = ''
  let err = null
  const lines = []
  const waiters = []
  socket.on('error', (e) => {
    err = e
    while (waiters.length) waiters.shift().reject(e)
  })
  socket.on('data', (chunk) => {
    buf += chunk.toString('utf8')
    let nl
    while ((nl = buf.indexOf('\r\n')) >= 0) {
      const line = buf.slice(0, nl)
      buf = buf.slice(nl + 2)
      if (waiters.length) waiters.shift().resolve(line)
      else lines.push(line)
    }
  })
  return {
    readLine() {
      if (err) return Promise.reject(err)
      if (lines.length) return Promise.resolve(lines.shift())
      return new Promise((resolve, reject) => waiters.push({ resolve, reject }))
    },
  }
}

// CLI entry: `node sender.mjs "subject" "body"`
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cfg = loadConfig()
  const [subject, text] = process.argv.slice(2)
  await sendMail({ ...cfg, subject: subject || 'DSH notify', text: text || '' })
  console.log(`dsh-notify-skill: mail sent to ${cfg.to}`)
}
