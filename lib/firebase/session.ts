import { cookies } from 'next/headers'
import { readSessionToken, type SessionUser } from '@/lib/session-token'

export type FirebaseUser = SessionUser

export async function getSessionUser(): Promise<FirebaseUser | null> {
  const cookieStore = await cookies()
  const raw = cookieStore.get('px_session')?.value
  return raw ? readSessionToken(raw) : null
}
