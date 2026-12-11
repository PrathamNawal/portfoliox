'use client'

import React, { useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { ToolChip } from '@/components/published/ToolChip'
import { AUTHORSHIP, GENAI_TOOLS, makeMedia, mediaKind, parseLinks, promptExcerpt, suggestTools, type MediaKind } from '@/lib/genai'
import type { GenAIAuthorship, GenAIData, GenAIMedia, PromptVisibility } from '@/types'

type Palette = { bg: string; surface: string; surface2: string; border: string; text: string; text2: string; text3: string; inputBg: string }

const KIND_LABEL: Record<MediaKind, string> = {
  flow: 'Google Flow', embed: 'Video embed', 'file-video': 'Video file', image: 'Image', link: 'Link',
}
// Exports are uploaded as-is (no compression); keep them to what a page can stream.
const MAX_EXPORT_MB = 50

async function uploadExport(file: File): Promise<string> {
  const res = await fetch('/api/upload/presign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: file.name, contentType: file.type }) })
  if (!res.ok) throw new Error('presign failed')
  const { url, publicUrl } = await res.json()
  const put = await fetch(url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
  if (!put.ok) throw new Error('upload failed')
  return publicUrl
}

// ── One clip: its link, the prompt behind it, a caption, an optional uploaded export ──
function MediaRow({ item, n, onChange, onRemove, palette }: {
  item: GenAIMedia; n: number; onChange: (m: GenAIMedia) => void; onRemove: () => void; palette: Palette
}) {
  const kind = mediaKind(item.url)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const field: React.CSSProperties = { width: '100%', fontSize: 13, lineHeight: 1.55, color: palette.text, background: palette.inputBg, border: `1px solid ${palette.border}`, borderRadius: 7, padding: '8px 10px', fontFamily: 'var(--px-font)', outline: 'none', resize: 'vertical' }

  const pickExport = () => {
    const inp = document.createElement('input')
    inp.type = 'file'; inp.accept = 'video/mp4,video/webm'
    inp.onchange = async e => {
      const f = (e.target as HTMLInputElement).files?.[0]
      if (!f) return
      if (f.size > MAX_EXPORT_MB * 1024 * 1024) { setError(`Exports up to ${MAX_EXPORT_MB} MB`); return }
      setError(null); setUploading(true)
      try { onChange({ ...item, fileUrl: await uploadExport(f) }) } catch { setError('Upload failed, try again') } finally { setUploading(false) }
    }
    inp.click()
  }

  return (
    <div style={{ border: `1px solid ${palette.border}`, borderRadius: 10, padding: 14, background: palette.surface, marginBottom: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 11, fontWeight: 800, color: palette.text3 }}>{String(n).padStart(2, '0')}</span>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '2px 8px', borderRadius: 4, color: kind === 'flow' ? '#4285F4' : palette.text2, background: kind === 'flow' ? 'rgba(66,133,244,0.1)' : palette.surface2 }}>{KIND_LABEL[kind]}</span>
        <a href={item.url} target="_blank" rel="noreferrer" style={{ flex: 1, minWidth: 0, fontSize: 12, color: palette.text2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.url}</a>
        <button type="button" onClick={onRemove} aria-label={`Remove clip ${n}`} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
          <Icon name="trash" size={13} color={palette.text3} />
        </button>
      </div>

      <label style={{ display: 'block', fontSize: 10, fontWeight: 700, color: palette.text3, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 5 }}>Prompt used <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(optional, feeds the write-up)</span></label>
      <textarea value={item.prompt ?? ''} onChange={e => onChange({ ...item, prompt: e.target.value })} rows={3}
        placeholder="Paste the prompt behind this clip: subject, style, camera, lighting, mood…" style={{ ...field, marginBottom: 8 }} />

      <input value={item.caption ?? ''} onChange={e => onChange({ ...item, caption: e.target.value })} placeholder="Caption (optional), e.g. Take 3 of 40: the push-in locked"
        style={{ ...field, resize: undefined, marginBottom: kind === 'flow' || kind === 'link' ? 8 : 0 }} />

      {/* A Flow or plain link plays on the page only as a link card; an uploaded export plays inline. */}
      {(kind === 'flow' || kind === 'link') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={pickExport} disabled={uploading}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 28, padding: '0 10px', fontSize: 12, fontWeight: 600, color: palette.text2, background: palette.surface2, border: `1px dashed ${palette.border}`, borderRadius: 6, cursor: uploading ? 'wait' : 'pointer', fontFamily: 'var(--px-font)' }}>
            <Icon name="upload" size={12} /> {uploading ? 'Uploading…' : item.fileUrl ? 'Replace export' : 'Add the MP4 export'}
          </button>
          <span style={{ fontSize: 11, color: item.fileUrl ? '#1A8A4A' : palette.text3 }}>
            {item.fileUrl ? '✓ Plays inline and loops on your portfolio card' : 'Optional: plays inline; otherwise readers open the link'}
          </span>
          {item.fileUrl && <button type="button" onClick={() => onChange({ ...item, fileUrl: undefined })} style={{ fontSize: 11, color: '#C94040', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--px-font)' }}>Remove export</button>}
          {error && <span role="alert" style={{ fontSize: 11, color: '#C94040' }}>{error}</span>}
        </div>
      )}
    </div>
  )
}

// ── The GenAI panel: media, tools, authorship, prompt visibility ──────────────
export function GenAIPanel({ data, onChange, palette }: { data: GenAIData; onChange: (d: GenAIData) => void; palette: Palette }) {
  const [paste, setPaste] = useState('')
  const [pasteError, setPasteError] = useState<string | null>(null)
  const set = <K extends keyof GenAIData>(k: K, v: GenAIData[K]) => onChange({ ...data, [k]: v })
  const label: React.CSSProperties = { fontSize: 10, fontWeight: 700, color: palette.text3, letterSpacing: '0.08em', textTransform: 'uppercase', display: 'block', marginBottom: 8 }
  const tone = { text: palette.text, bg: palette.surface2, border: palette.border }

  const addLinks = () => {
    const links = parseLinks(paste).filter(u => !data.media.some(m => m.url === u))
    if (!links.length) { setPasteError(paste.trim() ? 'No new http(s) links found' : null); return }
    const media = [...data.media, ...links.map(makeMedia)]
    // a Flow link means Flow was used: credit it without asking, the designer can still remove it
    const tools = media.some(m => mediaKind(m.url) === 'flow') && !data.tools.includes('Google Flow') ? ['Google Flow', ...data.tools] : data.tools
    onChange({ ...data, media, tools })
    setPaste(''); setPasteError(null)
  }

  const toggleTool = (name: string) => set('tools', data.tools.includes(name) ? data.tools.filter(t => t !== name) : [...data.tools, name])
  const suggested = suggestTools(data.media).filter(t => !data.tools.includes(t))
  const firstPrompt = data.media.find(m => m.prompt?.trim())?.prompt ?? ''

  return (
    <div style={{ marginTop: 32 }}>
      {/* Media */}
      <label style={label}>Your clips and images</label>
      <p style={{ fontSize: 12, color: palette.text3, lineHeight: 1.55, margin: '0 0 10px' }}>
        Paste Google Flow share links (one or many), or YouTube, Vimeo and direct file links. The first one leads the card.
      </p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
        <textarea value={paste} onChange={e => setPaste(e.target.value)} rows={2}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); addLinks() } }}
          placeholder="https://flow.google.com/shared/video/…"
          style={{ flex: 1, fontSize: 13, color: palette.text, background: palette.inputBg, border: `1.5px solid ${palette.border}`, borderRadius: 8, padding: '9px 12px', fontFamily: 'var(--px-font)', outline: 'none', resize: 'vertical' }} />
        <button type="button" onClick={addLinks}
          style={{ alignSelf: 'flex-start', height: 38, padding: '0 14px', fontSize: 13, fontWeight: 700, color: '#fff', background: '#E53416', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: 'var(--px-font)' }}>
          Add
        </button>
      </div>
      {pasteError && <div role="alert" style={{ fontSize: 12, color: '#C94040', marginBottom: 6 }}>{pasteError}</div>}
      <div style={{ marginTop: 10 }}>
        {data.media.map((m, i) => (
          <MediaRow key={m.id} item={m} n={i + 1} palette={palette}
            onChange={next => set('media', data.media.map(x => x.id === m.id ? next : x))}
            onRemove={() => set('media', data.media.filter(x => x.id !== m.id))} />
        ))}
      </div>

      {/* Tools */}
      <label style={{ ...label, marginTop: 24 }}>Tools used</label>
      {suggested.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10, padding: '8px 10px', borderRadius: 8, background: 'rgba(66,133,244,0.06)', border: '1px dashed rgba(66,133,244,0.35)' }}>
          <span style={{ fontSize: 12, color: palette.text2 }}>Found in your prompts:</span>
          {suggested.map(t => <ToolChip key={t} name={t} size="sm" tone={tone} onClick={() => toggleTool(t)} title={`Add ${t}`} />)}
        </div>
      )}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {GENAI_TOOLS.map(t => <ToolChip key={t.name} name={t.name} tone={tone} selected={data.tools.includes(t.name)} onClick={() => toggleTool(t.name)} />)}
      </div>

      {/* Authorship */}
      <label style={{ ...label, marginTop: 24 }}>Authorship</label>
      <div role="radiogroup" aria-label="Authorship" style={{ display: 'grid', gap: 6 }}>
        {(Object.keys(AUTHORSHIP) as GenAIAuthorship[]).map(k => {
          const on = data.authorship === k
          return (
            <button key={k} type="button" role="radio" aria-checked={on} onClick={() => set('authorship', k)}
              style={{ textAlign: 'left', padding: '10px 12px', borderRadius: 8, cursor: 'pointer', fontFamily: 'var(--px-font)', background: on ? 'rgba(229,52,22,0.06)' : palette.surface2, border: `1.5px solid ${on ? '#E53416' : palette.border}` }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: on ? '#E53416' : palette.text }}>{AUTHORSHIP[k].label}</div>
              <div style={{ fontSize: 12, color: palette.text3, marginTop: 2 }}>{AUTHORSHIP[k].note}</div>
            </button>
          )
        })}
      </div>

      {/* Prompt visibility */}
      <label style={{ ...label, marginTop: 24 }}>Show prompts on the page</label>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {([['full', 'In full'], ['excerpt', 'Excerpt'], ['private', 'Keep private']] as [PromptVisibility, string][]).map(([v, l]) => {
          const on = data.promptVisibility === v
          return (
            <button key={v} type="button" aria-pressed={on} onClick={() => set('promptVisibility', v)}
              style={{ height: 30, padding: '0 12px', fontSize: 12, fontWeight: 600, borderRadius: 999, cursor: 'pointer', fontFamily: 'var(--px-font)', color: on ? '#fff' : palette.text2, background: on ? '#1C1B18' : palette.surface2, border: `1px solid ${on ? '#1C1B18' : palette.border}` }}>
              {l}
            </button>
          )
        })}
      </div>
      <p style={{ fontSize: 12, color: palette.text3, lineHeight: 1.55, margin: '8px 0 0' }}>
        {data.promptVisibility === 'private'
          ? 'Prompts are used only to draft your write-up and never sent to the published page.'
          : data.promptVisibility === 'excerpt'
            ? firstPrompt ? `Readers see: “${promptExcerpt(firstPrompt)}”` : 'Readers see the first 160 characters of each prompt.'
            : 'Readers can open each prompt in full.'}
      </p>
    </div>
  )
}
