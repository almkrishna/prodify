import { useQuery } from '@tanstack/react-query'

import { queryKeys } from '../../../core/constants/queryKeys'
import { activityService } from '../services/activityService'
import type { ActivityVocabulary } from '../types/activity'

const EMPTY: ActivityVocabulary = { subjects: [], languages: [], platforms: [] }

export function useVocabulary(): ActivityVocabulary {
  const query = useQuery({
    queryKey: queryKeys.activityVocabulary,
    queryFn: activityService.getVocabulary,
    staleTime: 5 * 60_000,
  })
  return query.data ?? EMPTY
}
