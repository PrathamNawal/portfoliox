import type { CaseDiscipline } from '@/types'

// Discipline filter on a published profile: one designer, several kinds of work. Case studies are grouped by
// their discipline into the tabs a reviewer thinks in. Custom (or untagged) work shows only under All.
// A tab appears only when it has work, and the tabs appear only when at least two groups do: a one-kind
// portfolio needs no filter.

export type WorkGroup = 'product' | 'brand' | 'genai'
export type WorkFilter = 'all' | WorkGroup

export const WORK_GROUPS: { id: WorkGroup; label: string; disciplines: (CaseDiscipline | 'graphic')[] }[] = [
  { id: 'product', label: 'Product (UI/UX)',   disciplines: ['ux'] },
  { id: 'brand',   label: 'Brand and Graphic', disciplines: ['brand', 'graphic', 'illustration'] },
  { id: 'genai',   label: 'GenAI and Motion',  disciplines: ['genai', 'motion'] },
]

export function groupOf(discipline: string | null | undefined): WorkGroup | null {
  if (!discipline) return null
  return WORK_GROUPS.find(g => (g.disciplines as string[]).includes(discipline))?.id ?? null
}

export interface WorkTab { id: WorkFilter; label: string; count: number }

/** The tabs to show for these case studies: All first, then each group that has work. Empty when fewer than two groups do. */
export function workTabs(cases: { discipline?: string | null }[]): WorkTab[] {
  const counts = new Map<WorkGroup, number>()
  for (const cs of cases) {
    const g = groupOf(cs.discipline)
    if (g) counts.set(g, (counts.get(g) ?? 0) + 1)
  }
  if (counts.size < 2) return []
  return [
    { id: 'all', label: 'All', count: cases.length },
    ...WORK_GROUPS.filter(g => counts.has(g.id)).map(g => ({ id: g.id, label: g.label, count: counts.get(g.id)! })),
  ]
}

/** A requested filter (from ?work=), kept only when it names a tab that is shown; anything else is All. */
export function resolveWorkFilter(value: string | string[] | null | undefined, tabs: WorkTab[]): WorkFilter {
  const v = Array.isArray(value) ? value[0] : value
  return tabs.some(t => t.id === v) ? (v as WorkFilter) : 'all'
}

export function matchesFilter(discipline: string | null | undefined, filter: WorkFilter): boolean {
  return filter === 'all' || groupOf(discipline) === filter
}
