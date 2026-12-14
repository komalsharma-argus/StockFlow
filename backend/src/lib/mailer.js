import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

let transporter

function getTransporter() {
  if (!transporter) {
    if (!env.smtp.user || !env.smtp.pass) {
      throw new Error('Email is not configured: set SMTP_USER and SMTP_PASS in .env')
    }
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    })
  }
  return transporter
}

// Everything that sends email goes through here, so changing provider later
// (for example to an HTTP email API) only means rewriting this file.
export async function sendMail({ to, subject, text, html }) {
  await getTransporter().sendMail({ from: env.smtp.from, to, subject, text, html })
}
