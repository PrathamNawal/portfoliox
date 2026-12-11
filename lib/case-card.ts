import type { CaseStudy } from '@/types'
import type { CoverFit } from './cover'
import { cardLoop, type CardLoop } from './case-screens'
import { genaiOf } from './genai'

// What a Canvas case card shows, worked out on the server. The grid is a client component (it re-flows per
// discipline filter), so it gets these few fields instead of whole case studies with every section's text.

export interface CardData {
  id: string
  /** Position in the owner's order: keeps a card's number and placeholder colour the same under every filter. */
  index: number
  title: string
  discipline: string | null
  summary: string | null
  cover: string | null
  coverFit?: CoverFit
  nda: boolean
  loop: CardLoop | null
  tools: string[]
}

export function toCardData(cs: Partial<CaseStudy>, index: number, loops: boolean): CardData {
  const nda = !!cs.nda_enabled
  const summary = (cs.overview_data as { summary?: string } | null | undefined)?.summary
  return {
    id: cs.id!,
    index,
    title: cs.title || '',
    discipline: cs.discipline ?? null,
    summary: !nda && summary ? summary : null,
    cover: cs.cover_image_url ?? null,
    coverFit: cs.cover_fit,
    nda,
    loop: loops ? cardLoop({ blocks: cs.blocks ?? [], sections: cs.sections ?? [], cover_image_url: cs.cover_image_url ?? null, nda_enabled: nda, metadata: cs.metadata }) : null,
    tools: cs.discipline === 'genai' && !nda ? genaiOf(cs)?.tools ?? [] : [],
  }
}

// 2-up grid. The first open case is featured full width, and an odd leftover spans full width too, so no row
// ends half empty. NDA cases stay regular size. Run on the cards currently shown, so a filtered view re-flows.
export function caseGridOrder<T extends { nda: boolean }>(list: T[]): { card: T; wide: boolean; flip: boolean }[] {
  const items = list.map(card => ({ card, wide: false, flip: false }))
  if (items.length === 1) { items[0].wide = true; return items }
  if (items.length === 2) return items
  const open = (c: { card: T }) => !c.card.nda
  const hero = items.find(open)
  if (!hero) return items
  hero.wide = true
  const rest = items.filter(c => c !== hero)
  if (rest.length % 2 === 1) {
    const tail = [...rest].reverse().find(open)
    if (tail) { tail.wide = true; tail.flip = true }
  }
  return [hero, ...rest]
}
