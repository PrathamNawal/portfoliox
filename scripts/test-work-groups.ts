// Run: npx tsx scripts/test-work-groups.ts
// Discipline tabs on a published profile: which tabs show, what ?work= resolves to, and how the grid re-flows.
import { groupOf, workTabs, resolveWorkFilter, matchesFilter } from '../lib/work-groups'
import { caseGridOrder, toCardData } from '../lib/case-card'

let bad = 0
const eq = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log(`MISMATCH ${name}\n  want ${JSON.stringify(want)}\n  got  ${JSON.stringify(got)}`) }
}

// ── Groups ──
eq('ux', groupOf('ux'), 'product')
eq('illustration', groupOf('illustration'), 'brand')
eq('graphic', groupOf('graphic'), 'brand')
eq('genai', groupOf('genai'), 'genai')
eq('motion', groupOf('motion'), 'genai')
eq('custom', groupOf('custom'), null)
eq('none', groupOf(null), null)

// ── Tabs: only groups with work, and only when two or more groups have it ──
const hybrid = [{ discipline: 'ux' }, { discipline: 'genai' }, { discipline: 'genai' }, { discipline: 'custom' }, { discipline: null }]
eq('hybrid tabs', workTabs(hybrid).map(t => `${t.id}:${t.count}`), ['all:5', 'product:1', 'genai:2'])
eq('one kind: no tabs', workTabs([{ discipline: 'ux' }, { discipline: 'ux' }, { discipline: 'custom' }]), [])
eq('motion + genai is one group: no tabs', workTabs([{ discipline: 'motion' }, { discipline: 'genai' }]), [])
eq('empty', workTabs([]), [])
eq('tab order follows groups', workTabs([{ discipline: 'genai' }, { discipline: 'brand' }, { discipline: 'ux' }]).map(t => t.id), ['all', 'product', 'brand', 'genai'])

// ── ?work= ──
const tabs = workTabs(hybrid)
eq('known', resolveWorkFilter('genai', tabs), 'genai')
eq('array', resolveWorkFilter(['genai', 'ux'], tabs), 'genai')
eq('group without work', resolveWorkFilter('brand', tabs), 'all')
eq('junk', resolveWorkFilter('<script>', tabs), 'all')
eq('no tabs', resolveWorkFilter('genai', []), 'all')
eq('missing', resolveWorkFilter(undefined, tabs), 'all')

// ── Filtering ──
eq('all matches custom', matchesFilter('custom', 'all'), true)
eq('custom not in a group', matchesFilter('custom', 'genai'), false)
eq('motion under genai', matchesFilter('motion', 'genai'), true)

// ── Grid order re-flows on the cards shown (same rules as before the filter existed) ──
const card = (id: string, nda = false) => ({ id, nda })
const order = (ids: { id: string; nda: boolean }[]) => caseGridOrder(ids).map(x => `${x.card.id}${x.wide ? (x.flip ? '=wf' : '=w') : ''}`)
eq('one: wide', order([card('a')]), ['a=w'])
eq('two: side by side', order([card('a'), card('b')]), ['a', 'b'])
eq('three: hero + pair', order([card('a'), card('b'), card('c')]), ['a=w', 'b', 'c'])
eq('four: hero, pair, wide tail', order([card('a'), card('b'), card('c'), card('d')]), ['a=w', 'b', 'c', 'd=wf'])
eq('nda first: next open is hero', order([card('a', true), card('b'), card('c')]), ['b=w', 'a', 'c'])
eq('all nda: unchanged', order([card('a', true), card('b', true), card('c', true)]), ['a', 'b', 'c'])

// ── Card data: only what the card shows ──
const cd = toCardData({ id: 'x', title: 'T', discipline: 'genai', nda_enabled: true, overview_data: { summary: 'secret', role: '', timeline: '', team: '', metrics: [] }, metadata: { genai: { media: [], tools: ['Claude'], authorship: 'directed', promptVisibility: 'full' } } }, 3, true)
eq('nda: no summary, no tools, no loop', [cd.summary, cd.tools, cd.loop, cd.index], [null, [], null, 3])
const open = toCardData({ id: 'y', title: 'G', discipline: 'genai', metadata: { genai: { media: [{ id: 'm', url: 'https://flow.google.com/shared/video/1', fileUrl: 'https://x.co/a.mp4' }], tools: ['Google Flow'], authorship: 'directed', promptVisibility: 'full' } } }, 0, true)
eq('open genai card', [open.tools, open.loop], [['Google Flow'], { kind: 'clip', src: 'https://x.co/a.mp4' }])
eq('still motion: no loop', toCardData({ id: 'y', metadata: open.loop ? { genai: { media: [{ id: 'm', url: 'https://x.co/a.mp4' }], tools: [], authorship: 'directed', promptVisibility: 'full' } } : {} }, 0, false).loop, null)

console.log(bad ? `${bad} problem(s)` : 'ok')
process.exit(bad ? 1 : 0)
