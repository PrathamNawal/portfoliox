import assert from 'node:assert/strict'
import { createSessionToken, readSessionToken, SESSION_MAX_AGE } from '../lib/session-token'
import { publicCaseStudy } from '../lib/public-case'

process.env.SESSION_SECRET = 'test-secret'
const user = { uid: 'u1', email: 'a@example.com', name: 'Asha' }
const token = createSessionToken(user)
assert.deepEqual(readSessionToken(token), user)

const [payload, signature] = token.split('.')
const forged = Buffer.from(JSON.stringify({ ...user, uid: 'admin', exp: 9e9 })).toString('base64url')
assert.equal(readSessionToken(forged), null, 'unsigned cookie')
assert.equal(readSessionToken(Buffer.from(JSON.stringify(user)).toString('base64')), null, 'old-style cookie')
assert.equal(readSessionToken(`${forged}.${signature}`), null, 'swapped payload')
assert.equal(readSessionToken(`${payload}.AAAA`), null, 'wrong signature')
assert.equal(readSessionToken(`${token}.x`), null, 'extra part')
assert.equal(readSessionToken(token, Date.now() + (SESSION_MAX_AGE + 1) * 1000), null, 'expired')
process.env.SESSION_SECRET = 'another-secret'
assert.equal(readSessionToken(token), null, 'signed with another secret')

const cs = {
  id: 'c1', title: 'Secret launch', nda_enabled: true, nda_password_hash: 'HASH', ai_input_hash: 'H2',
  sections: [{ narrative: 'SECRET' }], overview_data: { summary: 'SECRET' }, blocks: ['SECRET'], problem: 'SECRET',
  what_i_did: 'SECRET', outcome_notes: 'SECRET', section_labels: { a: 'SECRET' }, cover_image_url: 'https://x/SECRET.png',
  a_column_added_later: 'SECRET',
}
const locked = JSON.stringify(publicCaseStudy(cs, true))
assert.ok(!/SECRET\.png|"SECRET"|HASH|H2/.test(locked), locked)
assert.equal(publicCaseStudy(cs, true).title, 'Secret launch')
assert.deepEqual(publicCaseStudy(cs, true).sections, [])
const open = publicCaseStudy(cs, false)
assert.deepEqual(Object.keys(open).filter(k => k === 'nda_password_hash' || k === 'ai_input_hash'), [])
assert.equal(open.problem, 'SECRET')
console.log('Security tests passed')
