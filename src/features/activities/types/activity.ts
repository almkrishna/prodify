export type ActivityType = 'Study' | 'Coding'

export type Activity = {
  id: number
  user_id: number
  activity_type: ActivityType
  activity_name: string
  subject: string | null
  topic: string | null
  notes: string | null
  takeaway: string | null
  activity_date: string
  start_time: string
  end_time: string
  duration_minutes: number
  difficulty: number | null
  focus_rating: number | null
  source: string
  external_ref: string | null
  coding_details: CodingDetails | null
  created_at: string
  updated_at: string
}

export type CodingDetails = {
  id: number
  activity_id: number
  language: string | null
  platform: string | null
  project_name: string | null
  problem_name: string | null
  problems_solved: number
  repository_url: string | null
}

export type CodingDetailsPayload = {
  language?: string | null
  platform?: string | null
  project_name?: string | null
  problem_name?: string | null
  problems_solved: number
  repository_url?: string | null
}

export type ActivityPayload = {
  activity_type: ActivityType
  activity_name: string
  subject?: string | null
  topic?: string | null
  notes?: string | null
  takeaway?: string | null
  activity_date: string
  start_time: string
  end_time: string
  difficulty?: number | null
  focus_rating?: number | null
  external_ref?: string | null
}

export type ActivityDefaults = {
  activity_type: ActivityType
  activity_name: string
  subject: string | null
  topic: string | null
  language: string | null
  platform: string | null
}

/** Values used before, most used first; offered as autocomplete. */
export type ActivityVocabulary = {
  subjects: string[]
  languages: string[]
  platforms: string[]
}

export type ActivityList = {
  items: Activity[]
  page: number
  limit: number
  total: number
  total_pages: number
}

export type ActivityFilters = {
  page?: number
  limit?: number
  type?: ActivityType | ''
  subject?: string
  date?: string
  search?: string
}

/** A pre-filled draft handed to the activity form (from the timer, quick log or GitHub). */
export type ActivityDraft = Partial<ActivityPayload> & {
  coding?: Partial<CodingDetailsPayload>
}

export type GitHubSuggestion = {
  external_ref: string
  repository: string
  repository_url: string
  activity_date: string
  push_count: number
  /** 0 when GitHub leaves the commits out of the event. */
  commit_count: number
  messages: string[]
  first_commit_time: string | null
  last_commit_time: string | null
}

export type GitHubSuggestions = {
  username: string
  items: GitHubSuggestion[]
  checked_days: number
}
