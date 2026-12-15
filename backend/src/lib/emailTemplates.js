import { env } from '../config/env.js'

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function layout(heading, bodyHtml) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px;">
      <h2 style="margin-top:0;font-size:20px;">${esc(heading)}</h2>
      ${bodyHtml}
      <p style="margin-top:28px;font-size:12px;color:#6b7280;">${esc(env.appName)}</p>
    </div>
  </body>
</html>`
}

const button = (href, label) =>
  `<p style="margin:24px 0;"><a href="${esc(href)}" style="background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;display:inline-block;">${esc(label)}</a></p>
   <p style="font-size:13px;color:#6b7280;">If the button does not work, copy this link into your browser:<br>${esc(href)}</p>`

export function passwordResetEmail({ name, link, minutes }) {
  const subject = `Reset your ${env.appName} password`
  const text = `Hello ${name},

We received a request to reset your ${env.appName} password.
Open this link to choose a new one (valid for ${minutes} minutes, one use only):

${link}

If you did not ask for this, ignore this email. Your password will not change.`
  const html = layout(
    'Reset your password',
    `<p>Hello ${esc(name)},</p>
     <p>We received a request to reset your password. The link below is valid for ${esc(minutes)} minutes and can be used once.</p>
     ${button(link, 'Choose a new password')}
     <p style="font-size:13px;">If you did not ask for this, you can ignore this email. Your password will not change.</p>`,
  )
  return { subject, text, html }
}

export function passwordChangedEmail({ name }) {
  const subject = `Your ${env.appName} password was changed`
  const text = `Hello ${name},

The password for your ${env.appName} account was just changed.
If this was you, no action is needed. If it was not, use "Forgot password" on the login page right away and tell your Admin.`
  const html = layout(
    'Your password was changed',
    `<p>Hello ${esc(name)},</p>
     <p>The password for your account was just changed.</p>
     <p>If this was you, no action is needed. If it was not, use <strong>Forgot password</strong> on the login page right away and tell your Admin.</p>`,
  )
  return { subject, text, html }
}

export function inviteEmail({ name, username, link, hours }) {
  const subject = `You have been invited to ${env.appName}`
  const text = `Hello ${name},

An account has been created for you on ${env.appName}.
Your username is: ${username}

Open this link to set your password (valid for ${hours} hours, one use only):

${link}

After that you can log in with your username and password.`
  const html = layout(
    `Welcome to ${env.appName}`,
    `<p>Hello ${esc(name)},</p>
     <p>An account has been created for you.</p>
     <p>Your username is: <strong>${esc(username)}</strong></p>
     <p>Use the button below to set your password. The link is valid for ${esc(hours)} hours and can be used once.</p>
     ${button(link, 'Set my password')}`,
  )
  return { subject, text, html }
}

export function verifyEmailEmail({ name, link, hours }) {
  const subject = `Confirm your email address for ${env.appName}`
  const text = `Hello ${name},

Please confirm this email address for your ${env.appName} account.
The link is valid for ${hours} hours and can be used once:

${link}

If you did not ask for this, ignore this email.`
  const html = layout(
    'Confirm your email address',
    `<p>Hello ${esc(name)},</p>
     <p>Please confirm this email address for your account. The link is valid for ${esc(hours)} hours and can be used once.</p>
     ${button(link, 'Confirm email address')}
     <p style="font-size:13px;">If you did not ask for this, you can ignore this email.</p>`,
  )
  return { subject, text, html }
}

export function emailChangedEmail({ name, newEmail }) {
  const subject = `The email on your ${env.appName} account was changed`
  const text = `Hello ${name},

The email address on your ${env.appName} account was changed to ${newEmail}.
If this was not you, tell your Admin right away.`
  const html = layout(
    'Your email address was changed',
    `<p>Hello ${esc(name)},</p>
     <p>The email address on your account was changed to <strong>${esc(newEmail)}</strong>.</p>
     <p>If this was not you, tell your Admin right away.</p>`,
  )
  return { subject, text, html }
}
