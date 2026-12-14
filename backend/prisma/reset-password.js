// Sets a new password for any user and forces a change at next login.
// Also clears any lockout and ends the user's existing sessions.
//
//   node prisma/reset-password.js <username> "<new-password>"
//
// Use quotes around the password so your shell does not mangle symbols.
// Handy during development and as a recovery tool if the Admin is locked out.
import 'dotenv/config'
import { prisma } from '../src/lib/prisma.js'
import { hashPassword } from '../src/lib/password.js'

const [usernameArg, newPassword] = process.argv.slice(2)

if (!usernameArg || !newPassword) {
  console.error('Usage: node prisma/reset-password.js <username> "<new-password>"')
  process.exit(1)
}
if (newPassword.length < 10 || Buffer.byteLength(newPassword, 'utf8') > 72) {
  console.error('Password must be at least 10 characters and at most 72 bytes.')
  process.exit(1)
}

const username = usernameArg.trim().toLowerCase()

async function main() {
  const user = await prisma.user.findUnique({ where: { username } })
  if (!user) throw new Error(`No user with username "${username}"`)

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(newPassword),
      mustChangePassword: true,
      failedLoginCount: 0,
      lockedUntil: null,
      passwordChangedAt: new Date(),
    },
  })

  await prisma.session.updateMany({
    where: { userId: user.id, revokedAt: null },
    data: { revokedAt: new Date() },
  })

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: 'PASSWORD_RESET_CLI',
      entity: 'User',
      entityId: String(user.id),
    },
  })

  console.log(`Password reset for "${username}". They must change it at next login.`)
}

main()
  .catch((err) => {
    console.error(err.message)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())