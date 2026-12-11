import type { CaseSection, CaseStudy, GenAIData, GenAIMedia, GenAIAuthorship, PromptVisibility } from '@/types'

// The GenAI card: a light case study for AI-made visuals. Media (mostly Google Flow share links) leads, the
// prompts behind it feed the write-up, and three short sections (Brief, Approach, Takeaway) tell the story in
// 300 words or fewer. Everything GenAI-specific lives in case_studies.metadata.genai, so no migration is needed.

// ── Tools ─────────────────────────────────────────────────────────────────────
// `icon` is a Simple Icons slug (checked against simple-icons 16.40); tools Simple Icons does not carry
// (OpenAI, Adobe, Midjourney, Runway, Kling) show a monogram in their brand colour instead.
export interface GenAITool { name: string; icon?: string; color: string; group: 'Google' | 'Assistants' | 'Generation' | 'Editing' }

export const GENAI_TOOLS: GenAITool[] = [
  { name: 'Google Flow',        icon: 'google',       color: '#4285F4', group: 'Google' },
  { name: 'Gemini',             icon: 'googlegemini', color: '#8E75B2', group: 'Google' },
  { name: 'Gemini Nano Banana', icon: 'googlegemini', color: '#F4B400', group: 'Google' },
  { name: 'ChatGPT',                                  color: '#10A37F', group: 'Assistants' },
  { name: 'Claude',             icon: 'claude',       color: '#D97757', group: 'Assistants' },
  { name: 'Midjourney',                               color: '#1C1B18', group: 'Generation' },
  { name: 'Runway',                                   color: '#1C1B18', group: 'Generation' },
  { name: 'Kling',                                    color: '#3B82F6', group: 'Generation' },
  { name: 'Sora',                                     color: '#10A37F', group: 'Generation' },
  { name: 'Firefly',                                  color: '#FF4F1F', group: 'Generation' },
  { name: 'After Effects',                            color: '#9999FF', group: 'Editing' },
  { name: 'Figma',              icon: 'figma',        color: '#F24E1E', group: 'Editing' },
]

const TOOL_BY_NAME = new Map(GENAI_TOOLS.map(t => [t.name.toLowerCase(), t]))

/** The catalog entry for a tool name, or a monogram-only entry for a tool the catalog does not know. */
export function toolOf(name: string): GenAITool {
  return TOOL_BY_NAME.get(name.trim().toLowerCase()) ?? { name: name.trim(), color: '#9A978E', group: 'Generation' }
}

export function toolIconUrl(tool: GenAITool): string | null {
  return tool.icon ? `https://cdn.simpleicons.org/${tool.icon}` : null
}

// Words that name a tool in a prompt or caption. Longest names first, so "Nano Banana" wins over "Gemini".
const TOOL_WORDS: [RegExp, string][] = [
  [/\bnano[\s-]?banana\b/i, 'Gemini Nano Banana'],
  [/\bgoogle flow\b|\bflow\.google\b|\bveo\s?\d?\b/i, 'Google Flow'],
  [/\bgemini\b/i, 'Gemini'],
  [/\bchat\s?gpt\b|\bgpt-?\d/i, 'ChatGPT'],
  [/\bclaude\b/i, 'Claude'],
  [/\bmidjourney\b|\bniji\b/i, 'Midjourney'],
  [/\brunway\b|\bgen-?[34]\b/i, 'Runway'],
  [/\bkling\b/i, 'Kling'],
  [/\bsora\b/i, 'Sora'],
  [/\bfirefly\b/i, 'Firefly'],
  [/\bafter effects\b/i, 'After Effects'],
]

/** Tools a designer most likely used, read from their media links and prompts. Suggestions only: they confirm. */
export function suggestTools(media: GenAIMedia[]): string[] {
  const found = new Set<string>()
  for (const m of media) {
    if (mediaKind(m.url) === 'flow') found.add('Google Flow')
    const text = `${m.prompt ?? ''} ${m.caption ?? ''}`
    for (const [re, name] of TOOL_WORDS) if (re.test(text)) found.add(name)
  }
  return GENAI_TOOLS.map(t => t.name).filter(n => found.has(n))
}

// ── Media links ───────────────────────────────────────────────────────────────
export type MediaKind = 'flow' | 'embed' | 'file-video' | 'image' | 'link'

const FLOW = /^https?:\/\/(?:www\.)?flow\.google(?:\.com)?\/.+/i
const EMBED = /youtube\.com\/(?:watch|shorts|embed)|youtu\.be\/|vimeo\.com\/\d|loom\.com\/share\//i
const FILE_VIDEO = /\.(mp4|webm|mov)(\?|#|$)/i
const IMAGE = /\.(png|jpe?g|webp|avif|gif)(\?|#|$)/i

export function mediaKind(url: string): MediaKind {
  const u = url.trim()
  if (FLOW.test(u)) return 'flow'
  if (EMBED.test(u)) return 'embed'
  if (FILE_VIDEO.test(u)) return 'file-video'
  if (IMAGE.test(u)) return 'image'
  return 'link'
}

export function isHttpUrl(url: string): boolean {
  try { const u = new URL(url.trim()); return u.protocol === 'https:' || u.protocol === 'http:' } catch { return false }
}

/** Split pasted text (one or many links, separated by spaces, commas or new lines) into distinct http(s) links. */
export function parseLinks(text: string): string[] {
  const out: string[] = []
  for (const raw of text.split(/[\s,]+/)) {
    // links pasted inside brackets or at the end of a sentence: drop the wrapping punctuation
    const url = raw.trim().replace(/^[(<\[]+/, '').replace(/[)>\].]+$/, '')
    if (isHttpUrl(url) && !out.includes(url)) out.push(url)
  }
  return out
}

/** The clip a card can loop silently: the first media item with a direct video file (an export or a file link). */
export function loopClip(data: GenAIData | undefined | null): string | null {
  for (const m of data?.media ?? []) {
    if (m.fileUrl && FILE_VIDEO.test(m.fileUrl)) return m.fileUrl
    if (FILE_VIDEO.test(m.url)) return m.url
  }
  return null
}

// ── Prompts ───────────────────────────────────────────────────────────────────
export const PROMPT_EXCERPT_CHARS = 160

export function promptExcerpt(prompt: string): string {
  const p = prompt.trim().replace(/\s+/g, ' ')
  if (p.length <= PROMPT_EXCERPT_CHARS) return p
  const cut = p.slice(0, PROMPT_EXCERPT_CHARS)
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), PROMPT_EXCERPT_CHARS - 20)).trimEnd() + '…'
}

/** What a reader sees of a prompt under the designer's chosen visibility; null hides it. */
export function visiblePrompt(prompt: string | undefined, visibility: PromptVisibility): string | null {
  if (!prompt?.trim() || visibility === 'private') return null
  return visibility === 'excerpt' ? promptExcerpt(prompt) : prompt.trim()
}

/** All prompts as one context block for the AI writer, numbered by clip. */
export function promptContext(media: GenAIMedia[]): string {
  return media.map(m => m.prompt?.trim()).filter(Boolean).map((p, i, all) => all.length > 1 ? `Clip ${i + 1}: ${p}` : p!).join('\n')
}

// ── Authorship ────────────────────────────────────────────────────────────────
export const AUTHORSHIP: Record<GenAIAuthorship, { label: string; note: string }> = {
  directed:  { label: 'AI-generated, human-directed', note: 'Generated with AI; I wrote the prompts, picked the takes and edited them.' },
  composite: { label: 'AI + manual compositing',      note: 'AI output combined with my own compositing, editing or design.' },
  assisted:  { label: 'AI-assisted',                  note: 'Mostly made by hand; AI helped with references or parts.' },
}

// ── Word budget ───────────────────────────────────────────────────────────────
export const GENAI_WORD_CAP = 300
export const GENAI_SECTIONS: CaseSection['type'][] = ['brief', 'approach', 'takeaway']

export const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length

/** Words used across Brief, Approach and Takeaway: the card's write-up is capped at GENAI_WORD_CAP. */
export function genaiWords(sections: CaseSection[]): number {
  return sections.filter(s => GENAI_SECTIONS.includes(s.type)).reduce((n, s) => n + wordCount(s.narrative ?? ''), 0)
}

// ── Data ──────────────────────────────────────────────────────────────────────
export function emptyGenAI(): GenAIData {
  return { media: [], tools: [], authorship: 'directed', promptVisibility: 'excerpt' }
}

export function makeMedia(url: string): GenAIMedia {
  return { id: Math.random().toString(36).slice(2, 10), url: url.trim(), prompt: '', caption: '' }
}

const AUTHORSHIPS = Object.keys(AUTHORSHIP) as GenAIAuthorship[]
const VISIBILITIES: PromptVisibility[] = ['full', 'excerpt', 'private']

/** Reads metadata.genai defensively: stored JSON may be partial or hand-edited. Only http(s) links survive. */
export function genaiOf(cs: Pick<CaseStudy, 'metadata'> | { metadata?: unknown }): GenAIData | null {
  const raw = (cs.metadata as { genai?: Partial<GenAIData> } | null | undefined)?.genai
  if (!raw || typeof raw !== 'object') return null
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  return {
    media: (Array.isArray(raw.media) ? raw.media : [])
      .filter(m => m && isHttpUrl(str(m.url)))
      .map(m => ({ id: str(m.id) || Math.random().toString(36).slice(2, 10), url: str(m.url).trim(), prompt: str(m.prompt), caption: str(m.caption), ...(isHttpUrl(str(m.fileUrl)) ? { fileUrl: str(m.fileUrl) } : {}) })),
    tools: (Array.isArray(raw.tools) ? raw.tools : []).filter((t): t is string => typeof t === 'string' && !!t.trim()),
    authorship: AUTHORSHIPS.includes(raw.authorship as GenAIAuthorship) ? raw.authorship as GenAIAuthorship : 'directed',
    promptVisibility: VISIBILITIES.includes(raw.promptVisibility as PromptVisibility) ? raw.promptVisibility as PromptVisibility : 'excerpt',
  }
}

/** The GenAI data as a published page may show it: private prompts never leave the server. */
export function publicGenAI(data: GenAIData): GenAIData {
  return { ...data, media: data.media.map(m => ({ ...m, prompt: visiblePrompt(m.prompt, data.promptVisibility) ?? '' })) }
}

/** A case study's metadata as a published page may carry it: GenAI prompts cut to their visibility, the rest kept. */
export function publishMetadata<T extends { metadata?: unknown }>(cs: T): T {
  const data = genaiOf(cs)
  if (!data) return cs
  return { ...cs, metadata: { ...(cs.metadata as object), genai: publicGenAI(data) } }
}
