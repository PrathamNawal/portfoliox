import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * The login cookie is `payload.signature`. The server signs it with a secret the browser never sees,
 * so nobody can write a cookie for another user. Changing the secret signs everyone out.
 */
export interface SessionUser {
  uid: string
  email: string
  name: string
}

export const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 days, in seconds

function secret(): string | undefined {
  // SESSION_SECRET is optional: the service-role key is already a server-only secret.
  return process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
}

function sign(payload: string, key: string): Buffer {
  return createHmac('sha256', key).update(`px-session-v1.${payload}`).digest()
}

export function createSessionToken(user: SessionUser, now = Date.now()): string {
  const key = secret()
  if (!key) throw new Error('No secret to sign sessions with: set SESSION_SECRET or SUPABASE_SERVICE_ROLE_KEY')
  const exp = Math.floor(now / 1000) + SESSION_MAX_AGE
  const payload = Buffer.from(JSON.stringify({ ...user, exp })).toString('base64url')
  return `${payload}.${sign(payload, key).toString('base64url')}`
}

/** The signed-in user, or null for anything unsigned, altered or expired. */
export function readSessionToken(token: string, now = Date.now()): SessionUser | null {
  const key = secret()
  const [payload, signature, extra] = token.split('.')
  if (!key || !payload || !signature || extra !== undefined) return null
  const given = Buffer.from(signature, 'base64url')
  const expected = sign(payload, key)
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const { uid, email, name, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (typeof uid !== 'string' || !uid || typeof exp !== 'number' || exp * 1000 <= now) return null
    return { uid, email, name }
  } catch {
    return null
  }
}
