import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../lib/errors.js'
import { createSession, findValidSession } from '../../lib/session.js'
import { logAudit } from '../../lib/audit.js'
import { toPublicUser } from './auth.service.js'

// Looks up a Google identity by Google's permanent id (the "sub").
const findIdentity = (sub) =>
  prisma.authIdentity.findUnique({
    where: { provider_providerUserId: { provider: 'google', providerUserId: sub } },
    include: { user: true },
  })

async function deny(error, profile, meta) {
  await logAudit({
    action: 'GOOGLE_LOGIN_DENIED',
    entity: 'User',
    entityId: profile.email ?? profile.sub,
    newValue: { reason: error, ip: meta.ip },
  })
  return { ok: false, error }
}

// Google sign-in never creates accounts. It only works for a person Admin has
// already created, matched by Google id, or (first time only) by a VERIFIED email.
export async function loginWithGoogle(profile, meta) {
  if (!profile.emailVerified) return deny('google_email_unverified', profile, meta)

  const now = new Date()
  let user
  const identity = await findIdentity(profile.sub)

  if (identity) {
    user = identity.user
    if (!user.isActive) return deny('account_disabled', profile, meta)
    await prisma.authIdentity.update({
      where: { id: identity.id },
      data: { lastLoginAt: now, email: profile.email },
    })
  } else {
    // First Google login: match on an email that Admin entered or the user verified.
    const byEmail = profile.email
      ? await prisma.user.findUnique({
          where: { email: profile.email },
          include: { identities: { select: { provider: true } } },
        })
      : null

    if (!byEmail || !byEmail.emailVerifiedAt) return deny('no_account', profile, meta)
    if (!byEmail.isActive) return deny('account_disabled', profile, meta)
    // This account already has a different Google account linked: do not add another.
    if (byEmail.identities.some((i) => i.provider === 'google')) {
      return deny('account_conflict', profile, meta)
    }

    user = byEmail
    await prisma.authIdentity.create({
      data: {
        userId: user.id,
        provider: 'google',
        providerUserId: profile.sub,
        email: profile.email,
        lastLoginAt: now,
      },
    })
    await logAudit({
      userId: user.id,
      action: 'GOOGLE_LINKED',
      entity: 'User',
      entityId: user.id,
      newValue: { how: 'first_login_email_match', ip: meta.ip },
    })
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: now } })
  const { token, session } = await createSession(user.id, meta)
  await logAudit({
    userId: user.id,
    action: 'LOGIN',
    entity: 'Session',
    entityId: session.id,
    newValue: { method: 'google', ip: meta.ip },
  })

  return { ok: true, token, session, user: toPublicUser(user) }
}

// "Connect Google" from inside the app. The person is already logged in, so no
// email match is needed. The session must still be the one that started the flow.
export async function linkToUser({ profile, expectedUserId, sessionToken }, meta) {
  const session = sessionToken ? await findValidSession(sessionToken) : null
  if (!session || !expectedUserId || session.userId !== expectedUserId) {
    return { ok: false, error: 'link_session_mismatch' }
  }
  if (!profile.emailVerified) return { ok: false, error: 'google_email_unverified' }

  const existing = await findIdentity(profile.sub)
  if (existing) {
    return {
      ok: false,
      error: existing.userId === session.userId ? 'already_linked' : 'google_already_linked',
    }
  }
  const mine = await prisma.authIdentity.findFirst({
    where: { userId: session.userId, provider: 'google' },
  })
  if (mine) return { ok: false, error: 'already_linked' }

  await prisma.authIdentity.create({
    data: {
      userId: session.userId,
      provider: 'google',
      providerUserId: profile.sub,
      email: profile.email,
      lastLoginAt: new Date(),
    },
  })
  await logAudit({
    userId: session.userId,
    action: 'GOOGLE_LINKED',
    entity: 'User',
    entityId: session.userId,
    newValue: { how: 'linked_from_account_page', ip: meta.ip },
  })
  return { ok: true }
}

export async function unlinkGoogle(userId, meta) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  // Never remove someone's only way to log in.
  if (!user.passwordHash) {
    throw new AppError(
      400,
      'Set a password first, otherwise you would have no way to log in',
      'NO_OTHER_LOGIN',
    )
  }
  const result = await prisma.authIdentity.deleteMany({
    where: { userId, provider: 'google' },
  })
  if (result.count === 0) throw new AppError(404, 'No Google account is linked', 'NOT_FOUND')

  await logAudit({
    userId,
    action: 'GOOGLE_UNLINKED',
    entity: 'User',
    entityId: userId,
    newValue: { ip: meta.ip },
  })
}

// Extra account facts for /auth/me (the account page needs them).
export async function getAccountInfo(userId) {
  const [user, identity] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        passwordHash: true,
        passwordChangedAt: true,
        createdAt: true,
        customer: { select: { name: true } },
      },
    }),
    prisma.authIdentity.findFirst({
      where: { userId, provider: 'google' },
      select: { email: true, lastLoginAt: true },
    }),
  ])
  return {
    hasPassword: !!user?.passwordHash,
    passwordChangedAt: user?.passwordChangedAt ?? null,
    accountCreatedAt: user?.createdAt ?? null,
    googleLinked: !!identity,
    googleEmail: identity?.email ?? null,
    googleLastUsedAt: identity?.lastLoginAt ?? null,
    customerName: user?.customer?.name ?? null,
  }
}
