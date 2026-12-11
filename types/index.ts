import type { ThemeId } from '@/lib/themes'
import type { CoverFit } from '@/lib/cover'
import type { MotionLevel } from '@/lib/motion'

export type Plan = 'free' | 'pro'
export type Role = 'user' | 'admin'
export type Discipline = 'ux' | 'graphic' | 'motion' | 'illustration'
export type Layout = 'canvas' | 'spotlight'
export type BlockType = 'image' | 'gallery' | 'figma' | 'compare' | 'text' | 'video' | 'stat'
export type GenerationSection = 'intro' | 'process' | 'outcome'
export type SectionLabel =
  | 'Intro' | 'Research' | 'Ideation' | 'Wireframes' | 'Process'
  | 'Prototype' | 'Testing' | 'Outcome' | 'Learnings'

// ── New section-based case study structure ───────────────────────────────────
export type CaseSectionType =
  | 'overview' | 'challenge' | 'research' | 'process' | 'solution' | 'impact' | 'whatsnext' | 'custom'
  // GenAI card sections (lib/genai.ts): short, together capped at 300 words
  | 'brief' | 'approach' | 'takeaway'

export type CaseDiscipline = 'ux' | 'brand' | 'motion' | 'illustration' | 'genai' | 'custom'

// ── GenAI card (stored in case_studies.metadata.genai; see lib/genai.ts) ──────
export type GenAIAuthorship = 'directed' | 'composite' | 'assisted'
export type PromptVisibility = 'full' | 'excerpt' | 'private'

export interface GenAIMedia {
  id: string
  /** The shared link: mostly a Google Flow share link, or YouTube / Vimeo / a direct file. */
  url: string
  /** Optional uploaded export of the same clip, played on the page when the link itself cannot be embedded. */
  fileUrl?: string
  /** The prompt behind this clip: input for the write-up, shown per promptVisibility. */
  prompt?: string
  caption?: string
}

export interface GenAIData {
  media: GenAIMedia[]
  tools: string[]
  authorship: GenAIAuthorship
  promptVisibility: PromptVisibility
}

export interface CaseSection {
  id: string
  type: CaseSectionType
  title: string
  narrative: string        // rich text HTML
  blocks: Block[]          // visual blocks within this section
  isSample?: boolean       // true when pre-filled with template content
}

export interface OverviewData {
  summary: string
  role: string
  timeline: string
  team: string
  metrics: { label: string; value: string }[]
}

export interface Profile {
  id: string
  name: string
  bio: string | null
  avatar_url: string | null
  discipline: Discipline | null
  skills: string[]
  layout: Layout
  /** Published-portfolio theme. Optional until the profile_theme migration is applied. */
  theme?: ThemeId
  /** Motion level. Optional until the profile_motion migration is applied. */
  motion?: MotionLevel
  /** Show the designer illustration (Canvas layout). Optional until the profile_scene migration is applied. */
  scene?: boolean
  /** Story layout for Work Experience. Optional until the experience_story migration is applied. */
  exp_story?: boolean
  /** Show "~N years" in the Work Experience heading. Optional until the experience_years migration is applied. */
  exp_years?: boolean
  slug: string | null
  plan: Plan
  role: Role
  social_links: SocialLinks
  resume_url: string | null
  onboarding_complete: boolean
  created_at: string
  updated_at: string
}

export interface SocialLinks {
  linkedin?: string
  dribbble?: string
  behance?: string
  twitter?: string
  website?: string
}

export interface Block {
  id: string
  type: BlockType
  sectionLabel: string
  caption?: string
  // image
  imageUrl?: string
  // gallery
  images?: { url: string; caption: string }[]
  // figma
  figmaUrl?: string
  // compare
  beforeUrl?: string
  afterUrl?: string
  // text
  html?: string
  // video
  videoUrl?: string
  // stat callout
  statValue?: string
  statLabel?: string
  statNote?: string
}

export interface CaseStudy {
  id: string
  user_id: string
  title: string
  problem: string | null
  what_i_did: string | null
  outcome_notes: string | null
  cover_image_url: string | null
  /** How the cover fills card shapes. Optional until the cover_fit migration is applied. */
  cover_fit?: CoverFit
  blocks: Block[]
  metadata: CaseStudyMetadata
  section_labels: Record<string, string>
  nda_enabled: boolean
  published: boolean
  display_order: number
  ai_generated: AIGenerated
  // New section-based structure
  sections: CaseSection[] | null
  discipline: CaseDiscipline | null
  overview_data: OverviewData | null
  created_at: string
  updated_at: string
}

export interface CaseStudyMetadata {
  client?: string
  role?: string
  duration?: string
  platform?: string
  genai?: GenAIData
}

export interface AIGenerated {
  intro?: string
  process?: string
  outcome?: string
}

export interface Testimonial {
  id: string
  user_id: string
  name: string
  title_and_company: string
  linkedin_url: string | null
  quote: string
  photo_url: string | null
  display_order: number
  created_at: string
}

/** One screenshot on a role's exhibit stage. w/h are the natural pixel size (they set the layout ratio). */
export interface ExperienceScreen {
  url: string
  w: number
  h: number
  caption?: string
}

export interface ExperienceAward {
  title: string
  /** Short detail such as the month, e.g. "Sep 2024". */
  note?: string
  image?: ExperienceScreen
}

export interface WorkExperience {
  id: string
  user_id: string
  role: string
  company: string
  logo_url: string | null
  start_month: string
  end_month: string | null
  is_current: boolean
  description: string | null
  discipline_tag: string | null
  /** Story layout fields. Optional until the experience_story migration is applied. */
  headline?: string | null
  stat_value?: string | null
  stat_label?: string | null
  screens?: ExperienceScreen[] | null
  /** An award earned in this role. Optional until the experience_award migration is applied. */
  award?: ExperienceAward | null
  display_order: number
  created_at: string
}

export interface ToolStackItem {
  id: string
  user_id: string
  tool_name: string
  display_order: number
}

export interface AnalyticsEvent {
  id: number
  user_id: string
  case_study_id: string | null
  event_type: 'page_view' | 'case_study_view' | 'preview'
  visitor_fingerprint: string | null
  time_on_page_seconds: number | null
  recorded_at: string
}

export interface AdminUser {
  id: string
  email: string
  name: string
  joined: string
  cases: number
  plan: Plan
  role: Role
}
