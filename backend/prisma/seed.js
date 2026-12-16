// Creates the first Admin. Safe to run more than once: it does nothing if an
// Admin already exists.
//   node prisma/seed.js
// Optional env vars: SEED_ADMIN_NAME, SEED_ADMIN_USERNAME, SEED_ADMIN_PASSWORD,
// SEED_ADMIN_EMAIL (Google email, if the Admin will also use Google sign-in).
import 'dotenv/config'
import crypto from 'node:crypto'
import { prisma } from '../src/lib/prisma.js'
import { hashPassword } from '../src/lib/password.js'

async function main() {
  const existing = await prisma.user.findFirst({ where: { role: 'ADMIN' } })
  if (existing) {
    console.log(`An Admin already exists (username: ${existing.username}). Nothing to do.`)
    return
  }

  const username = (process.env.SEED_ADMIN_USERNAME || 'admin').trim().toLowerCase()
  const generated = !process.env.SEED_ADMIN_PASSWORD
  const password = process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(12).toString('base64url')

  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() || null

  await prisma.user.create({
    data: {
      name: process.env.SEED_ADMIN_NAME || 'Admin',
      username,
      email,
      emailVerifiedAt: email ? new Date() : null, // entered by you, so trusted
      passwordHash: await hashPassword(password),
      role: 'ADMIN',
      mustChangePassword: true, // forced change at first login
    },
  })

  console.log(`Admin created. Username: ${username}`)
  if (generated) console.log(`Temporary password (shown once): ${password}`)
  console.log('You will be asked to change the password at first login.')
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
