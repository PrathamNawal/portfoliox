// Build a GenAI Work case study for PortfolioX from a small JSON spec, check it, and print the SQL that writes it.
// Used by .claude/skills/genai-case-study/SKILL.md.
//
//   npx tsx scripts/genai-case-study.ts <spec.json>              insert as a new, unpublished case study
//   npx tsx scripts/genai-case-study.ts <spec.json> --update <id> rewrite an existing one (keeps its published state)
//
// The SQL goes to stdout; checks and warnings go to stderr. Any failed check exits 1 and prints no SQL.

import { readFileSync } from 'node:fs'
import { GENAI_TOOLS, GENAI_WORD_CAP, genaiWords, mediaKind } from '../lib/genai'
import type { CaseSection, GenAIAuthorship } from '../types'

interface SectionSpec { title: string; text: string }
interface Spec {
  slug: string                    // profile slug, e.g. muskanmaheshwari
  title: string                   // "Client — what the film does", e.g. "JusRecruit — Selling an Agentic ATS in 10 Seconds"
  summary: string                 // one line, e.g. "JusRecruit — a 10-second AI promo for an Agentic ATS, made with X and Y."
  role: string
  team?: string
  timeline?: string
  cover: string | null            // absolute URL of the cover image
  tools: string[]                 // names from lib/genai.ts GENAI_TOOLS, in the order they were used
  authorship?: GenAIAuthorship    // default 'directed'
  media: { url: string; fileUrl?: string; prompt?: string; caption?: string }[]
  brief: SectionSpec
  approach: SectionSpec
  takeaway: SectionSpec
}

const [specPath, flag, updateId] = process.argv.slice(2)
if (!specPath || (flag && (flag !== '--update' || !updateId))) {
  console.error('usage: npx tsx scripts/genai-case-study.ts <spec.json> [--update <case-study-id>]')
  process.exit(2)
}
const spec: Spec = JSON.parse(readFileSync(specPath, 'utf8'))

const errors: string[] = []
const warn: string[] = []
const fail = (m: string) => errors.push(m)

// ── Shape ─────────────────────────────────────────────────────────────────────
for (const k of ['slug', 'title', 'summary', 'role'] as const) if (!spec[k]?.trim()) fail(`missing ${k}`)
for (const k of ['brief', 'approach', 'takeaway'] as const) if (!spec[k]?.title?.trim() || !spec[k]?.text?.trim()) fail(`missing ${k}.title or ${k}.text`)
if (!spec.media?.length) fail('media: add at least one clip')
;(spec.media ?? []).forEach((m, i) => {
  if (!/^https:\/\//.test(m.url)) fail(`media[${i}].url must be an https URL`)
  if (m.fileUrl && !/\.(mp4|webm|mov)(\?|#|$)/i.test(m.fileUrl)) fail(`media[${i}].fileUrl must be a direct video file`)
  if (mediaKind(m.url) === 'flow' && !m.fileUrl) warn.push(`media[${i}] is a Flow link with no MP4: it shows as a "Watch on Google Flow" card, not an inline video`)
  if (!m.prompt?.trim()) warn.push(`media[${i}] has no prompt (it is stored privately for the editor and AI writer)`)
})
const known = new Set(GENAI_TOOLS.map(t => t.name))
for (const t of spec.tools ?? []) if (!known.has(t)) fail(`tool "${t}" is not in GENAI_TOOLS (lib/genai.ts); use: ${GENAI_TOOLS.map(t => t.name).join(', ')}`)
if (!spec.tools?.length) fail('tools: list every tool used (e.g. "Gemini Nano Banana" for frames, "Google Flow" for video)')
// Standing instruction: Gemini Nano Banana makes the frames on every GenAI case study, until the user says otherwise.
if (spec.tools?.length && !spec.tools.includes('Gemini Nano Banana')) fail('tools: Gemini Nano Banana is always used for the frames; add it (see SKILL.md standing instructions)')
if (!spec.cover) warn.push('no cover image: the portfolio card will have no picture')
if (spec.authorship && !['directed', 'composite', 'assisted'].includes(spec.authorship)) fail('authorship must be directed, composite or assisted')

// ── Public text: no prompt details, plain English ─────────────────────────────
const publicText: [string, string][] = [
  ['title', spec.title], ['summary', spec.summary],
  ...(['brief', 'approach', 'takeaway'] as const).flatMap(k => [[`${k}.title`, spec[k]?.title ?? ''], [`${k}.text`, spec[k]?.text ?? '']] as [string, string][]),
  ...(spec.media ?? []).map((m, i) => [`media[${i}].caption`, m.caption ?? ''] as [string, string]),
]

// The prompt is never shown or described: no hex codes, timings, scripted lines or talk of prompting.
const PROMPT_TRACES: [RegExp, string][] = [
  [/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/i, 'a hex colour code (say "the brand\'s green palette" instead)'],
  [/\bprompt(s|ed|ing)?\b/i, 'the word "prompt"'],
  [/\bstoryboard/i, '"storyboard" (describes how the prompt was written)'],
  [/\b\d+(\.\d+)?\s*[-–]\s*\d+(\.\d+)?\s*s\b|\(\s*\d+\s*s\s*\)/i, 'a timestamp like "0–3s"'],
  [/\bscene \d\b/i, 'prompt-style scene numbering'],
  [/\bvoice-?over\s*[:"“]/i, 'a quoted voiceover line (copies the script)'],
  [/"[^"]{12,}"|“[^”]{12,}”/, 'a quoted line (likely copied from the prompt or script)'],
]
// Words that made the JusRecruit copy hard to read. Keep the English simple.
const HARD_WORDS = [
  'bookend', 'land the idea', 'land that idea', 'earn its moment', 'earns its', 'seamless', 'leverage', 'elevate',
  'synergy', 'holistic', 'paradigm', 'juxtapos', 'evocative', 'cinematic language', 'visual grammar', 'ethos',
  'interplay', 'tapestry', 'delve', 'utilise', 'utilize', 'myriad', 'plethora', 'facilitate', 'in order to',
]

for (const [where, text] of publicText) {
  for (const [re, what] of PROMPT_TRACES) if (re.test(text)) fail(`${where}: contains ${what}`)
  for (const w of HARD_WORDS) if (text.toLowerCase().includes(w)) fail(`${where}: "${w}" is not plain English, say it simply`)
  for (const s of text.split(/(?<=[.!?])\s+/)) {
    const n = s.split(/\s+/).filter(Boolean).length
    if (n > 28) warn.push(`${where}: a ${n}-word sentence, consider splitting it: "${s.slice(0, 60)}…"`)
  }
}

// ── Sections and word budget ──────────────────────────────────────────────────
const rid = (p: string) => p + Math.random().toString(36).slice(2, 8)
const sections: CaseSection[] = [
  { id: rid('ov'), type: 'overview', title: 'Overview', narrative: '', blocks: [], isSample: false },
  { id: rid('br'), type: 'brief', title: spec.brief?.title, narrative: spec.brief?.text, blocks: [], isSample: false },
  { id: rid('ap'), type: 'approach', title: spec.approach?.title, narrative: spec.approach?.text, blocks: [], isSample: false },
  { id: rid('ta'), type: 'takeaway', title: spec.takeaway?.title, narrative: spec.takeaway?.text, blocks: [], isSample: false },
] as CaseSection[]
const words = errors.length ? 0 : genaiWords(sections)
if (words > GENAI_WORD_CAP) fail(`write-up is ${words} words; the cap is ${GENAI_WORD_CAP}`)

if (errors.length) {
  console.error('✗ Not ready:\n  - ' + errors.join('\n  - '))
  if (warn.length) console.error('Warnings:\n  - ' + warn.join('\n  - '))
  process.exit(1)
}

// ── SQL ───────────────────────────────────────────────────────────────────────
const genai = {
  media: spec.media.map(m => ({ id: rid('m'), url: m.url, ...(m.fileUrl ? { fileUrl: m.fileUrl } : {}), ...(m.prompt ? { prompt: m.prompt.trim() } : {}), ...(m.caption ? { caption: m.caption } : {}) })),
  tools: spec.tools,
  authorship: spec.authorship ?? 'directed',
  promptVisibility: 'private',   // always: prompts are never shown on a published page
}
const overview = {
  summary: spec.summary, role: spec.role, team: spec.team ?? 'Solo', timeline: spec.timeline ?? '',
  metrics: [0, 1, 2].map(() => ({ value: '', label: '' })),   // never invent metrics
}

const tag = '$gx$'
const j = (o: unknown) => { const s = JSON.stringify(o); if (s.includes(tag)) throw new Error('text contains the SQL quote tag'); return `${tag}${s}${tag}::jsonb` }
const t = (s: string | null) => s === null ? 'null' : `${tag}${s}${tag}`
const profile = `(select id from profiles where slug = ${t(spec.slug)})`

const sql = updateId
  ? `update case_studies set title = ${t(spec.title)}, discipline = 'genai', sections = ${j(sections)}, overview_data = ${j(overview)},
  metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object('genai', ${j(genai)}), cover_image_url = ${t(spec.cover)}, updated_at = now()
where id = ${t(updateId)} and user_id = ${profile}
returning id, title, published;`
  : `insert into case_studies (user_id, title, discipline, sections, overview_data, metadata, cover_image_url, cover_fit, published, display_order, blocks, section_labels)
select ${profile}, ${t(spec.title)}, 'genai', ${j(sections)}, ${j(overview)}, ${j({ genai })}, ${t(spec.cover)}, 'fill', false, 0, '[]'::jsonb, '{}'::jsonb
where exists ${profile}
returning id, title, published;`

console.error(`✓ Ready: ${words}/${GENAI_WORD_CAP} words, tools: ${spec.tools.join(', ')}, prompt: private`)
if (warn.length) console.error('Warnings:\n  - ' + warn.join('\n  - '))
console.log(sql)
