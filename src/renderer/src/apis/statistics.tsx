import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { DocumentStatisticsData, DocumentStatisticsParams } from '@shared/type'

export const statisticsKeys = {
  all: ['statistics'] as const,
  overview: (params?: DocumentStatisticsParams) =>
    [...statisticsKeys.all, 'overview', params] as const
}

export function useDocumentStatistics(
  params?: DocumentStatisticsParams
): UseQueryResult<DocumentStatisticsData> {
  return useQuery({
    queryKey: statisticsKeys.overview(params),
    queryFn: () => window.api.statistics.getOverview(params) as Promise<DocumentStatisticsData>,
    placeholderData: (previousData) => previousData
  })
}
