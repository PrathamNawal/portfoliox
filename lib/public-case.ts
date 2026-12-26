/**
 * What may leave the server on a public page. Everything passed to a client component ends up in the
 * page source, so a locked case study keeps only what the password gate and a locked card draw.
 */
const SHOWN_WHEN_LOCKED = ['id', 'user_id', 'title', 'discipline', 'published', 'display_order', 'cover_fit', 'nda_enabled']

/** Never sent to a visitor, locked or not. */
const NEVER_PUBLIC = ['nda_password_hash', 'ai_input_hash']

export function publicCaseStudy<T extends object>(cs: T, locked: boolean): T {
  const entries = Object.entries(cs).filter(([key]) =>
    locked ? SHOWN_WHEN_LOCKED.includes(key) : !NEVER_PUBLIC.includes(key),
  )
  const empty = locked ? { sections: [], blocks: [], metadata: {}, ai_generated: {}, overview_data: null, cover_image_url: null } : {}
  return { ...empty, ...Object.fromEntries(entries) } as T
}
