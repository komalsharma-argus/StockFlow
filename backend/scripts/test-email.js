// Checks that your Gmail settings work, before testing the real flows.
//   npm run test:email -- you@example.com
import { sendMail } from '../src/lib/mailer.js'
import { env } from '../src/config/env.js'

const to = process.argv[2]
if (!to) {
  console.error('Usage: npm run test:email -- <recipient email>')
  process.exit(1)
}

try {
  await sendMail({
    to,
    subject: `${env.appName} test email`,
    text: 'If you can read this, email sending works.',
    html: '<p>If you can read this, <strong>email sending works</strong>.</p>',
  })
  console.log(`Sent a test email to ${to}. Check the inbox (and the spam folder).`)
} catch (err) {
  console.error('Sending failed:', err.message)
  process.exitCode = 1
}
