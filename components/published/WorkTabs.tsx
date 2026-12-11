'use client'

import React, { useCallback, useState } from 'react'
import type { WorkFilter, WorkTab } from '@/lib/work-groups'

/** The active filter, mirrored into ?work= so a filtered view can be shared (e.g. a GenAI-first link for a studio). */
export function useWorkFilter(initial: WorkFilter): [WorkFilter, (f: WorkFilter) => void] {
  const [filter, setFilter] = useState<WorkFilter>(initial)
  const choose = useCallback((f: WorkFilter) => {
    setFilter(f)
    try {
      const url = new URL(window.location.href)
      if (f === 'all') url.searchParams.delete('work')
      else url.searchParams.set('work', f)
      window.history.replaceState(window.history.state, '', url)
    } catch { /* the filter still works without the URL */ }
  }, [])
  return [filter, choose]
}

/** Toggle buttons, one per tab; a polite live region says what is shown after a change. */
export function WorkTabs({ tabs, filter, onChange }: { tabs: WorkTab[]; filter: WorkFilter; onChange: (f: WorkFilter) => void }) {
  const [announce, setAnnounce] = useState('')
  if (tabs.length === 0) return null
  return (
    <>
      <div className="pxp-worktabs" role="group" aria-label="Filter work">
        {tabs.map(t => (
          <button key={t.id} type="button" className="pxp-worktab" aria-pressed={filter === t.id}
            onClick={() => { onChange(t.id); setAnnounce(t.id === 'all' ? `Showing all ${t.count} projects` : `Showing ${t.count} ${t.label} project${t.count === 1 ? '' : 's'}`) }}>
            {t.label}<span className="pxp-worktab__n">{t.count}</span>
          </button>
        ))}
      </div>
      <p className="pxp-sr" aria-live="polite">{announce}</p>
    </>
  )
}

/** Spotlight: the server-rendered cards stay as they are; the ones outside the filter are hidden. */
export function FilteredList({ tabs, initial, groups, className, children }: {
  tabs: WorkTab[]; initial: WorkFilter; groups: (string | null)[]; className: string; children: React.ReactNode[]
}) {
  const [filter, setFilter] = useWorkFilter(initial)
  return (
    <>
      <WorkTabs tabs={tabs} filter={filter} onChange={setFilter} />
      <div className={className}>
        {React.Children.map(children, (child, i) => (
          <div className="pxp-worktabs__item" hidden={filter !== 'all' && groups[i] !== filter}>{child}</div>
        ))}
      </div>
    </>
  )
}
