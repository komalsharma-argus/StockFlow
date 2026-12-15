import { env } from '../config/env.js'
import { sendMail } from './mailer.js'
import { issueToken } from './userTokens.js'
import {
  passwordResetEmail,
  inviteEmail,
  verifyEmailEmail,
  emailChangedEmail,
} from './emailTemplates.js'

// Tokens go after "#" in the link, so they are never sent to a server or
// leaked in referrer headers. The React pages read them from location.hash.

export async function sendResetLink(user, ip) {
  const token = await issueToken({
    userId: user.id,
    purpose: 'PASSWORD_RESET',
    ttlMs: env.resetTokenMinutes * 60 * 1000,
    ip,
  })
  const link = `${env.frontendUrl}/reset-password#token=${token}`
  await sendMail({
    to: user.email,
    ...passwordResetEmail({ name: user.name, link, minutes: env.resetTokenMinutes }),
  })
}

export async function sendInvite(user, ip) {
  const token = await issueToken({
    userId: user.id,
    purpose: 'INVITE',
    ttlMs: env.inviteTokenHours * 60 * 60 * 1000,
    ip,
  })
  const link = `${env.frontendUrl}/set-password#token=${token}`
  await sendMail({
    to: user.email,
    ...inviteEmail({ name: user.name, username: user.username, link, hours: env.inviteTokenHours }),
  })
}

// Sent to the NEW address. The user's email only changes after the link is used.
export async function sendEmailVerification(user, newEmail, ip) {
  const token = await issueToken({
    userId: user.id,
    purpose: 'EMAIL_VERIFY',
    email: newEmail,
    ttlMs: env.verifyTokenHours * 60 * 60 * 1000,
    ip,
  })
  const link = `${env.frontendUrl}/verify-email#token=${token}`
  await sendMail({
    to: newEmail,
    ...verifyEmailEmail({ name: user.name, link, hours: env.verifyTokenHours }),
  })
}

// Sent to the OLD address, so a hijacked account cannot quietly swap it.
export async function sendEmailChangedNotice(user, oldEmail, newEmail) {
  await sendMail({ to: oldEmail, ...emailChangedEmail({ name: user.name, newEmail }) })
}
