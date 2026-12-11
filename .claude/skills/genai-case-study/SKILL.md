---
name: genai-case-study
description: Publish a GenAI Work case study on a PortfolioX profile from an MP4 video or a Google Flow link plus the prompt behind it. Use this by default whenever someone asks for a GenAI / AI video / Google Flow / Nano Banana / Veo case study, shares an AI-generated clip with its prompt for a portfolio, or asks to edit one that already exists (e.g. on /p/muskanmaheshwari).
---

# GenAI case study

Turns one AI-made clip (an MP4 file or a Google Flow link) and its prompt into a published GenAI Work case study
on a PortfolioX profile, in one pass. The reference is the JusRecruit case study on Muskan Maheshwari's profile:
https://portfoliox-mu-nine.vercel.app/muskanmaheshwari/case/9cfe337e-499b-4340-b66d-5cab00a6d1a9
Its final spec is `example-jusrecruit.json` next to this file. Match its shape, length and tone.

Every rule below comes from feedback on that first case study. Follow them the first time, so the user doesn't have to ask for the same fixes again.

**Standing instructions from the user (Pratham, the repo owner), given 2026-12-11. They hold until the user says otherwise:**
- **Do it in one go.** A request for a GenAI case study is also the request to merge its media PR and publish the case
  study. Don't stop to ask "merge?" or "publish?", and don't wait for copy approval. Run every step through to
  `published = true`, then report. The user edits after it is live if needed.
- **Gemini Nano Banana is always a tool.** The user makes the static frames in Gemini Nano Banana and turns them into video
  in Google Flow. Every GenAI case study lists `["Gemini Nano Banana", "Google Flow"]` (plus any other tool the user names),
  and says so in the Approach section, the media caption and the summary. Don't ask whether it was used.

## Facts you need

- Data lives in Supabase project **PortfolioX**, id `lgcoqzogtoikohfvdojf`. Use the Supabase MCP `execute_sql`.
  A profile is `profiles` (`id`, `slug`, `name`). Its case studies are `case_studies` rows with `user_id = profiles.id`.
- A GenAI case study is a row with `discipline = 'genai'`. Its sections are `overview`, `brief`, `approach` and `takeaway`,
  plus `metadata.genai = { media[], tools[], authorship, promptVisibility }`. See `lib/genai.ts` and `types/index.ts`.
  No code change or migration is needed to add one.
- Public pages: `https://portfoliox-mu-nine.vercel.app/p/<slug>`, and the case study at `/<slug>/case/<id>`.
  They are not cached (`force-dynamic`), so a database change shows on the next page load.
- **Video hosting:** the Supabase buckets accept images only, and cloud sessions cannot reach `*.supabase.co`.
  So videos and covers go in the repo at `public/genai/<slug>/` and are served from the production domain after
  a merge and deploy. Cloud sessions also cannot open `flow.google` or `vercel.app`. You can't watch a Flow
  link or load the live page, so say so; don't claim you checked it.

## Steps

1. **Collect** the profile slug (default `muskanmaheshwari` if the user means Muskan), the MP4 or Flow link and the
   prompt. Tools are Gemini Nano Banana (frames) and Google Flow (video) by default, plus any others the user names.
   Don't ask about tools. Read the profile's other case studies for the role and client context.
   For example, her JusRecruit brand case study gives the role "Graphic Designer".
   - **Flow link only, no MP4:** it shows as a "Watch on Google Flow" card, not a playing video, and you can't
     see it. Don't stop to ask for the MP4: write from the prompt and the user's notes, use a cover the user gave
     you (or none), publish, and say in the report that sending the MP4 would make the clip play inline.

2. **Prepare the media** (MP4):
   ```bash
   scripts/genai-media.sh <file.mp4> <slug> <client-short-name> [cover-seconds] <scratchpad-dir>
   ```
   It remuxes the file with no re-encode (the script checks every stream survived), saves a cover frame, and writes
   `sheet.jpg`, 8 frames across the clip. **Read `sheet.jpg`** and describe the film from what you see,
   not only from the prompt. Pick the cover from the most telling frame, usually the product on screen, not the logo card.
   Rerun with a different `cover-seconds` if needed.

3. **Write the spec**: copy `example-jusrecruit.json` to your scratchpad and fill it in. The media URLs are
   `https://portfoliox-mu-nine.vercel.app/genai/<slug>/<name>.mp4` and `…/<name>-cover.jpg`.
   **When the user also gave a Flow link**, set `media[0].url` to the Flow link and put the MP4 in `media[0].fileUrl`:
   the page then plays the MP4 inline and shows "Watch in full quality on Google Flow ↗" under it. Flow downloads
   are often 720p or lower, so ask the user to download the highest-resolution export Flow offers (1080p or upscaled).
   We never re-encode, so the page is only as sharp as the file we're given. Put the user's exact prompt
   in `media[0].prompt`. It is stored privately for the editor and the AI writer, and never published.

4. **Check and build**:
   ```bash
   npx tsx scripts/genai-case-study.ts <spec.json> > <scratchpad>/case.sql
   ```
   Fix every `✗` it reports and rerun. It enforces the writing rules below. Read the warnings too.

5. **Ship the media**: commit `public/genai/<slug>/` on your working branch, push, and open a PR (draft per the
   session rules). Insert the case study **unpublished** by running `case.sql` with `execute_sql`, and note the returned `id`.

6. **Publish**: the media must be live before the case study is published, or the page shows a broken video.
   - Merge the media PR yourself, without asking (standing instruction above). A draft PR can't merge, so first mark it
     ready (`gh api -X POST repos/PrathamNawal/portfoliox/pulls/<n>/ccr/ready_for_review`), then squash-merge it
     (`gh api -X PUT repos/PrathamNawal/portfoliox/pulls/<n>/merge -f merge_method=squash`). Merge only when its checks
     pass and the PR changes nothing but `public/genai/<slug>/`. If a check fails or it can't merge, stop and tell the user.
   - Wait for the Vercel status on the merge commit to be `success` and for a Production deployment of that commit
     (`gh api repos/PrathamNawal/portfoliox/commits/<sha>/status`, `…/deployments`).
   - Then `update case_studies set published = true, updated_at = now() where id = '<id>'`.

7. **Report** once it is live: give the case study link, the final copy in full, the tools, and the word count. Ask the
   user to open the page and play the clip, since you can't load it. Offer edits; don't ask for approval.

To **edit** a published case study, change the spec and run
`npx tsx scripts/genai-case-study.ts <spec.json> --update <id>`. It rewrites the content and keeps the published state.
The `--update` run replaces the stored prompt with the spec's `media[].prompt`, so put the real prompt back in the spec
first (read it with `select metadata->'genai'->'media' from case_studies where id = '<id>'`). For a one-field tweak,
a targeted `jsonb_set` update is fine.

## Writing rules

- **Never show or describe the prompt.** `promptVisibility` is always `private`. The copy has no hex codes
  (say "JusRecruit's green brand colours"), no timestamps like "0–3s", no "Scene 1", no quoted voiceover or script
  lines, and no "prompt" or "storyboard". Write about creative decisions you can see in the film, not how the prompt was written.
- **Plain, simple English.** Short sentences and everyday words, as if explaining to a friend. No jargon or clever
  phrasing ("bookending", "land the idea", "earn its moment", "seamless", "leverage"). If a sentence needs reading twice, rewrite it.
- **Three sections, 300 words or less together.** Around 200–240 words is right. Use short section titles.
  - **Brief:** what the product is in one plain sentence, who the video is for, its length, the brand look, and the one action it asks for.
  - **Approach:** open with how the story is built, and in the second sentence **how the tools were used**
    (e.g. "I made the key frames in Gemini Nano Banana, then brought them into Google Flow to turn them into video.").
    Then three bold-labelled bullets for the story beats (e.g. **Problem / Product / Result**), then one short paragraph of
    choices visible in the film (same character at start and end, brand colours in the UI, on-screen text that works on mute).
  - **Takeaway:** one lesson, two or three short sentences, with a title that says it (e.g. "Show the problem first").
- **Tools:** always `"Gemini Nano Banana"` (frames) then `"Google Flow"` (video), plus any other tool the user names,
  in the order used, using names from `GENAI_TOOLS` in `lib/genai.ts`. Name the same tools in the Approach section, the media caption and the summary.
- **Title:** "Client — what the film does", e.g. "JusRecruit — Selling an Agentic ATS in 10 Seconds".
  Summary: "Client — a N-second AI promo for X, made with Tool A and Tool B."
- **Don't invent anything**: no metrics, timelines, take counts, budgets or results the user didn't give. Leave
  metrics empty. Authorship is `directed` unless the user says the clip was composited (`composite`) or mostly hand-made (`assisted`).
