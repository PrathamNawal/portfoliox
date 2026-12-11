'use client'

import React, { useEffect, useRef, useState } from 'react'
import { toolOf, toolIconUrl } from '@/lib/genai'

// A tool credit on a GenAI card: the tool's icon (Simple Icons) and its name. When the tool has no icon, or the
// icon fails to load, its initial shows in the brand colour instead, so a chip never renders empty.
export function ToolChip({ name, size = 'md', selected, onClick, title, tone }: {
  name: string
  /** Colours for surfaces outside a theme scope (the editor's own light/dark palette). */
  tone?: { text: string; bg: string; border: string }
  size?: 'sm' | 'md'
  /** Picker use: a selectable chip. Omit for a plain credit. */
  selected?: boolean
  onClick?: () => void
  title?: string
}) {
  const tool = toolOf(name)
  const [failed, setFailed] = useState(false)
  const img = useRef<HTMLImageElement>(null)
  // An icon that failed before hydration never reaches onError: catch it on mount instead.
  useEffect(() => { const el = img.current; if (el && el.complete && el.naturalWidth === 0) setFailed(true) }, [])
  const src = failed ? null : toolIconUrl(tool)
  const icon = size === 'sm' ? 14 : 16
  const picker = onClick !== undefined

  const body = (
    <>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} src={src} alt="" width={icon} height={icon} onError={() => setFailed(true)} style={{ display: 'block', flexShrink: 0 }} />
      ) : (
        <span aria-hidden="true" style={{ width: icon, height: icon, borderRadius: 4, background: tool.color, color: '#fff', fontSize: icon * 0.62, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, lineHeight: 1 }}>
          {tool.name[0]?.toUpperCase()}
        </span>
      )}
      <span>{tool.name}</span>
    </>
  )

  const style: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    height: size === 'sm' ? 26 : 30, padding: size === 'sm' ? '0 9px' : '0 11px',
    fontSize: size === 'sm' ? 12 : 13, fontWeight: 600, letterSpacing: '-0.01em',
    borderRadius: 999, fontFamily: 'var(--px-font)', whiteSpace: 'nowrap',
    color: tone?.text ?? 'var(--px-text)',
    background: selected ? `${tool.color}1F` : (tone?.bg ?? 'var(--px-surface-2)'),
    border: `1px solid ${selected ? tool.color : (tone?.border ?? 'var(--px-border)')}`,
  }

  if (picker) {
    return (
      <button type="button" onClick={onClick} aria-pressed={selected} title={title} style={{ ...style, cursor: 'pointer' }}>
        {body}
      </button>
    )
  }
  return <span style={style} title={title}>{body}</span>
}
