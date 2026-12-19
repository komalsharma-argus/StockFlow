import { OAuth2Client, CodeChallengeMethod } from 'google-auth-library'
import { env } from '../config/env.js'

export const isGoogleConfigured = () =>
  !!(env.google.clientId && env.google.clientSecret && env.google.redirectUri)

const makeClient = () =>
  new OAuth2Client({
    clientId: env.google.clientId,
    clientSecret: env.google.clientSecret,
    redirectUri: env.google.redirectUri,
  })

// Step 1: the address to send the browser to. PKCE: we keep the verifier (in a
// cookie) and give Google only its hash, so a stolen code is useless on its own.
export async function buildAuthUrl(state) {
  const client = makeClient()
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync()
  const url = client.generateAuthUrl({
    scope: ['openid', 'email', 'profile'],
    state,
    prompt: 'select_account',
    code_challenge: codeChallenge,
    code_challenge_method: CodeChallengeMethod.S256,
  })
  return { url, codeVerifier }
}

// Step 2: swap the code for tokens and verify the ID token (signature, expiry,
// issuer, and that it was issued for OUR client id).
export async function exchangeCode(code, codeVerifier) {
  const client = makeClient()
  const { tokens } = await client.getToken({ code, codeVerifier })
  if (!tokens.id_token) throw new Error('Google did not return an ID token')

  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.google.clientId,
  })
  const payload = ticket.getPayload()

  return {
    sub: payload.sub, // Google's permanent id for this person
    email: payload.email ? payload.email.toLowerCase() : null,
    emailVerified: payload.email_verified === true,
    name: payload.name ?? null,
  }
}
