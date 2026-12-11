'use client'

import React from 'react'
import { CoverImage } from './CoverImage'
import { CaseCardLink } from './CaseCardLink'
import { PrototypeLoop } from './PrototypeLoop'
import { ToolChip } from './ToolChip'
import { WorkTabs, useWorkFilter } from './WorkTabs'
import { caseGridOrder, type CardData } from '@/lib/case-card'
import { matchesFilter, type WorkFilter, type WorkTab } from '@/lib/work-groups'

const GRAD = [
  'linear-gradient(135deg,#2A1B4A 0%,#5B3FA6 60%,#7B5EE0 100%)',
  'linear-gradient(135deg,#0D2218 0%,#1A5C38 100%)',
  'linear-gradient(135deg,#1A1028 0%,#2D1B4A 50%,#3A1B5A 100%)',
  'linear-gradient(135deg,#2A1018 0%,#5A1A2A 100%)',
]

const CASE_DISCIPLINE_LABELS: Record<string, string> = {
  ux: 'UX / Product',
  brand: 'Brand & Identity',
  motion: 'Motion',
  illustration: 'Illustration',
  graphic: 'Graphic / Visual',
  genai: 'GenAI',
  custom: 'Custom',
}

/** The Canvas case grid with its discipline tabs. Filtering re-runs the grid order, so the shown cards re-flow. */
export function CanvasCaseGrid({ cards, tabs, initial, slug }: { cards: CardData[]; tabs: WorkTab[]; initial: WorkFilter; slug: string }) {
  const [filter, setFilter] = useWorkFilter(initial)
  const shown = cards.filter(c => matchesFilter(c.discipline, filter))
  return (
    <>
      <WorkTabs tabs={tabs} filter={filter} onChange={setFilter} />
      <div className="pxp-grid">
        {caseGridOrder(shown).map(({ card, wide, flip }) => <CanvasCaseCard key={card.id} card={card} slug={slug} wide={wide} flip={flip} />)}
      </div>
    </>
  )
}

function CanvasCaseCard({ card, slug, wide, flip }: { card: CardData; slug: string; wide: boolean; flip: boolean }) {
  const { id, index, title, nda, cover, summary, tools, loop } = card
  const grad = GRAD[index % GRAD.length]
  const disciplineLabel = card.discipline ? CASE_DISCIPLINE_LABELS[card.discipline] : null

  return (
    <CaseCardLink href={`/${slug}/case/${id}`} className={`pxp-card${wide ? ' pxp-card--wide' : ''}${flip ? ' pxp-card--flip' : ''}`} index={index % 4} caseId={id} morph={!nda}>
      <div className="pxp-card__media" data-vt-cover={id}>
        {cover ? (
          <CoverImage url={cover} fit={card.coverFit} label={`${title} cover`} />
        ) : (
          <div className="pxp-card__ph" style={{ background: grad }}>
            <span className="pxp-card__num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            {disciplineLabel && <span className="pxp-card__kind">{disciplineLabel}</span>}
            <p className="pxp-card__ph-title">{title}</p>
          </div>
        )}
        {loop && <PrototypeLoop loop={loop} label={title} />}
        {nda && (
          <div className="pxp-card__nda">
            <div className="pxp-card__nda-icon">
              <svg viewBox="0 0 20 20" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" width="18" height="18" aria-hidden="true"><rect x="4" y="9.5" width="12" height="8.5" rx="2"/><path d="M7.5 9.5V7a2.5 2.5 0 0 1 5 0v2.5"/></svg>
            </div>
            <span className="pxp-card__nda-label">NDA PROTECTED</span>
          </div>
        )}
      </div>

      <div className="pxp-card__body">
        {disciplineLabel && cover && !nda && <span className="pxp-tag">{disciplineLabel}</span>}
        <h3 className={`pxp-card__title${summary ? '' : ' pxp-card__title--flush'}`}>{title}</h3>
        {summary && <p className="pxp-card__summary">{summary}</p>}
        {tools.length > 0 && (
          <ul className="pxp-card__tools" aria-label="Tools used">
            {tools.slice(0, 4).map(t => <li key={t}><ToolChip name={t} size="sm" /></li>)}
            {tools.length > 4 && <li className="pxp-card__tools-more">+{tools.length - 4}</li>}
          </ul>
        )}
        {nda && <p className="pxp-card__note">Password required to view</p>}
        {!nda && (
          <div className="pxp-card__cta"><span>View project</span><span aria-hidden="true">→</span></div>
        )}
      </div>
    </CaseCardLink>
  )
}
