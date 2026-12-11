'use client'

import React, { useEffect, useRef } from 'react'
import { VideoEmbed } from './BlockRenderer'
import { ToolChip } from './ToolChip'
import { AUTHORSHIP, mediaKind } from '@/lib/genai'
import type { GenAIData, GenAIMedia } from '@/types'

// The published GenAI card: the media leads (a Flow link plays from its uploaded export, or opens on Flow),
// then the tool credits and the authorship label. Prompts arrive already cut to their visibility by the server.

function FlowCard({ url, lead }: { url: string; lead: boolean }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className={`px-genai-flow${lead ? ' px-genai-flow--lead' : ''}`}>
      <span className="px-genai-flow__play" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><polygon points="8,5 19,12 8,19" /></svg>
      </span>
      <span className="px-genai-flow__text"><b>Watch on Google Flow</b><i>flow.google.com ↗</i></span>
    </a>
  )
}

// The lead clip starts muted on its own, unless the reader asked for reduced motion; the rest wait for a click.
function Clip({ src, lead }: { src: string; lead: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (!lead || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    ref.current?.play().catch(() => { /* autoplay refused: the controls are there */ })
  }, [lead])
  return <video ref={ref} className="px-genai-video" src={src} controls loop muted playsInline preload="metadata" />
}

function MediaView({ item, lead }: { item: GenAIMedia; lead: boolean }) {
  // An uploaded export plays inline whatever the link is; the link stays one click away.
  if (item.fileUrl) return <Clip src={item.fileUrl} lead={lead} />
  const kind = mediaKind(item.url)
  if (kind === 'flow') return <FlowCard url={item.url} lead={lead} />
  if (kind === 'image') {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="px-genai-img" src={item.url} alt={item.caption || ''} loading={lead ? 'eager' : 'lazy'} />
  }
  if (kind === 'file-video') return <Clip src={item.url} lead={lead} />
  return <VideoEmbed url={item.url} />
}

function MediaItem({ item, lead }: { item: GenAIMedia; lead: boolean }) {
  const kind = mediaKind(item.url)
  return (
    <figure className={`px-genai-item${lead ? ' px-genai-item--lead' : ''}`}>
      <MediaView item={item} lead={lead} />
      {(item.caption || item.prompt || (item.fileUrl && kind === 'flow')) && (
        <figcaption>
          {item.caption && <p className="px-genai-cap">{item.caption}</p>}
          {item.fileUrl && kind === 'flow' && <a className="px-genai-src" href={item.url} target="_blank" rel="noreferrer">Watch in full quality on Google Flow ↗</a>}
          {item.prompt && (
            <details className="px-genai-prompt">
              <summary>Prompt</summary>
              <p>{item.prompt}</p>
            </details>
          )}
        </figcaption>
      )}
    </figure>
  )
}

/** The media stage: the first clip large, the rest in a grid under it. */
export function GenAIMediaStage({ data }: { data: GenAIData }) {
  if (!data.media.length) return null
  const [lead, ...rest] = data.media
  return (
    <section className="px-genai-stage" aria-label="Work">
      <MediaItem item={lead} lead />
      {rest.length > 0 && (
        <div className="px-genai-grid">
          {rest.map(m => <MediaItem key={m.id} item={m} lead={false} />)}
        </div>
      )}
    </section>
  )
}

/** Tool credits and the authorship label, under the title. */
export function GenAICredits({ data }: { data: GenAIData }) {
  const a = AUTHORSHIP[data.authorship]
  if (!data.tools.length && !a) return null
  return (
    <div className="px-genai-credits">
      {data.tools.length > 0 && (
        <ul className="px-genai-tools" aria-label="Tools used">
          {data.tools.map(t => <li key={t}><ToolChip name={t} /></li>)}
        </ul>
      )}
      {a && <p className="px-genai-author" title={a.note}><span aria-hidden="true">✦</span> {a.label}</p>}
    </div>
  )
}
