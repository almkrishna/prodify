export const queryKeys = {
  dashboard: ['dashboard'] as const,
  activities: ['activities'] as const,
  activityDefaults: ['activities', 'defaults'] as const,
  goals: ['goals'] as const,
  analytics: ['analytics'] as const,
  reviewWeekly: ['review', 'weekly'] as const,
  reviewPrompts: ['review', 'prompts'] as const,
  githubSuggestions: ['integrations', 'github'] as const,
  profile: ['settings', 'profile'] as const,
}

/** Every key that depends on activity data; invalidate after any activity change. */
export const activityDependentKeys = [
  queryKeys.dashboard,
  queryKeys.activities,
  queryKeys.goals,
  queryKeys.analytics,
  queryKeys.reviewWeekly,
  queryKeys.reviewPrompts,
  queryKeys.githubSuggestions,
]
