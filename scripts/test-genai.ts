// Run: npx tsx scripts/test-genai.ts
// The GenAI card's pure logic: link detection (Google Flow share links first), tool suggestions from prompts,
// prompt visibility (private prompts never reach a published page), the 300-word budget, and the card loop.
import { mediaKind, parseLinks, suggestTools, visiblePrompt, promptExcerpt, genaiOf, publicGenAI, publishMetadata, genaiWords, loopClip, toolOf, toolIconUrl, makeMedia } from '../lib/genai'
import { cardLoop } from '../lib/case-screens'
import { DISCIPLINE_SAMPLES } from '../lib/case-study-samples'
import type { CaseSection } from '../types'

let bad = 0
const eq = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log(`MISMATCH ${name}\n  want ${JSON.stringify(want)}\n  got  ${JSON.stringify(got)}`) }
}

// ── Links: the three reference Flow links, plus the other kinds ──
const FLOW = [
  'https://flow.google.com/shared/video/821d5545-4b4d-4910-b2ef-90bb81529cc0',
  'https://flow.google.com/shared/video/73100421-ba7c-41c9-945c-959f6d7e9272',
  'https://flow.google.com/shared/video/ce03cd22-7015-4189-a712-77da10ff6c6d',
]
for (const u of FLOW) eq(`flow ${u.slice(-6)}`, mediaKind(u), 'flow')
eq('youtube', mediaKind('https://youtu.be/dQw4w9WgXcQ'), 'embed')
eq('vimeo', mediaKind('https://vimeo.com/123456'), 'embed')
eq('mp4', mediaKind('https://x.supabase.co/storage/v1/object/public/a/1.mp4'), 'file-video')
eq('gif', mediaKind('https://cdn.example.com/loop.gif?v=2'), 'image')
eq('other', mediaKind('https://www.behance.net/gallery/1'), 'link')
eq('not flow (lookalike)', mediaKind('https://flow.google.evil.com/x'), 'link')

eq('parse: lines, commas, duplicates, junk', parseLinks(`${FLOW[0]}\n${FLOW[1]}, ${FLOW[0]} not-a-link javascript:alert(1) (${FLOW[2]})`), FLOW)

// ── Tools: a Flow link credits Flow; prompts name the rest, longest name first ──
const media = [
  { ...makeMedia(FLOW[0]), prompt: 'Slow push-in, rain on glass. Stills made with Nano Banana, script polished in ChatGPT.' },
  { ...makeMedia('https://youtu.be/dQw4w9WgXcQ'), prompt: 'Upscaled in Midjourney v7; captions by Claude' },
]
eq('suggest tools', suggestTools(media), ['Google Flow', 'Gemini Nano Banana', 'ChatGPT', 'Claude', 'Midjourney'])
eq('nano banana is not plain gemini', suggestTools([{ ...makeMedia('https://a.b/c'), prompt: 'nano-banana edit' }]), ['Gemini Nano Banana'])
eq('icons: claude has one', toolIconUrl(toolOf('Claude')), 'https://cdn.simpleicons.org/claude')
eq('icons: chatgpt falls back to a monogram', toolIconUrl(toolOf('ChatGPT')), null)
eq('unknown tool keeps its name', toolOf('  Krea ').name, 'Krea')

// ── Prompt visibility ──
const long = 'A slow cinematic push-in through a rain-streaked kitchen window at dusk, warm tungsten light inside, blue-grey monsoon sky outside, steam rising from a steel kettle on the hob, shallow depth of field.'
eq('private hides', visiblePrompt(long, 'private'), null)
eq('full keeps', visiblePrompt(long, 'full'), long)
const ex = visiblePrompt(long, 'excerpt')!
if (!(ex.length <= 161 && ex.endsWith('…') && long.startsWith(ex.slice(0, -1)))) { bad++; console.log('EXCERPT', ex) }
eq('short excerpt untouched', promptExcerpt('Rain on glass'), 'Rain on glass')

// publishMetadata: what a published page receives
const cs = { metadata: { client: 'Acme', genai: { media, tools: ['Google Flow'], authorship: 'directed', promptVisibility: 'private' } } }
const pub = publishMetadata(cs).metadata as { client: string; genai: { media: { prompt: string }[] } }
eq('private prompts stripped', pub.genai.media.map(m => m.prompt), ['', ''])
eq('other metadata kept', pub.client, 'Acme')
eq('stored data untouched', (cs.metadata.genai.media[0].prompt ?? '').length > 0, true)
eq('no genai: unchanged', publishMetadata({ metadata: { client: 'x' } }), { metadata: { client: 'x' } })

// genaiOf: stored JSON is read defensively
const messy = genaiOf({ metadata: { genai: { media: [{ url: FLOW[0] }, { url: 'javascript:alert(1)' }, null, { url: FLOW[1], fileUrl: 'data:x' }], tools: ['Claude', 3, ''], authorship: 'robot', promptVisibility: 'nope' } } })!
eq('only http(s) media', messy.media.map(m => m.url), [FLOW[0], FLOW[1]])
eq('bad fileUrl dropped', messy.media[1].fileUrl, undefined)
eq('tools filtered', messy.tools, ['Claude'])
eq('defaults', [messy.authorship, messy.promptVisibility], ['directed', 'excerpt'])
eq('no genai', genaiOf({ metadata: {} }), null)
eq('public keeps excerpt', publicGenAI({ ...messy, media: [{ ...messy.media[0], prompt: long }] }).media[0].prompt, ex)

// ── Word budget: the sample stays under 300 ──
const sample = DISCIPLINE_SAMPLES.genai.sections
const words = genaiWords(sample)
if (!(words > 150 && words <= 300)) { bad++; console.log('SAMPLE WORDS', words) }
eq('sample sections', sample.map(s => s.type), ['overview', 'brief', 'approach', 'takeaway'])
eq('only genai sections count', genaiWords([{ id: 'x', type: 'challenge', title: '', narrative: 'one two three', blocks: [] } as CaseSection]), 0)

// ── Card loop: the first uploaded export ──
const withExport = { media: [makeMedia(FLOW[0]), { ...makeMedia(FLOW[1]), fileUrl: 'https://x.co/take3.mp4' }], tools: [], authorship: 'directed' as const, promptVisibility: 'excerpt' as const }
eq('loop clip', loopClip(withExport), 'https://x.co/take3.mp4')
eq('card loop', cardLoop({ blocks: [], sections: [], cover_image_url: null, nda_enabled: false, metadata: { genai: withExport } }), { kind: 'clip', src: 'https://x.co/take3.mp4' })
eq('nda: no loop', cardLoop({ blocks: [], sections: [], cover_image_url: null, nda_enabled: true, metadata: { genai: withExport } }), null)
eq('no export: no loop', loopClip({ ...withExport, media: [makeMedia(FLOW[0])] }), null)

console.log(bad ? `${bad} problem(s)` : 'ok')
process.exit(bad ? 1 : 0)
