import { queryClient } from '@/lib/utils'
import {
  useMutation,
  useQuery,
  type UseMutationResult,
  type UseQueryResult
} from '@tanstack/react-query'
import { DocumentListParams, IncomingDocumentsData, QueryPagination } from '@shared/type'
import { confidentialityLevelsKeys } from './confidentiality-levels'
import { deliveryMethodsKeys } from './delivery-methods'
import { departmentKeys } from './department'
import { documentTypeKeys } from './document-type'
import { partnersKeys } from './partners'
import { peopleKeys } from './people'
import { requirementKeys } from './requirement'
import { statisticsKeys } from './statistics'
import { urgencyLevelsKeys } from './urgency-levels'

export const incomingDocumentsKeys = {
  all: ['incoming-documents'] as const,
  lists: () => [...incomingDocumentsKeys.all, 'list'] as const,
  list: (params?: {
    page?: number
    limit?: number
    keyword?: string
    filters?: Array<{ field: string; value: string }>
  }) => [...incomingDocumentsKeys.lists(), params] as const,
  details: () => [...incomingDocumentsKeys.all, 'detail'] as const,
  detail: (id: number) => [...incomingDocumentsKeys.details(), id] as const
}

type IncomingDocumentSavePayload = Partial<Omit<IncomingDocumentsData, 'id' | 'created_at'>>

const RELATION_CACHE_KEYS = [
  { idField: 'partner_id', nameField: 'partner_name', getQueryKey: () => partnersKeys.lists() },
  { idField: 'type_id', nameField: 'type_name', getQueryKey: () => documentTypeKeys.lists() },
  {
    idField: 'urgency_id',
    nameField: 'urgency_name',
    getQueryKey: () => urgencyLevelsKeys.lists()
  },
  {
    idField: 'confidentiality_id',
    nameField: 'confidentiality_name',
    getQueryKey: () => confidentialityLevelsKeys.lists()
  },
  {
    idField: 'delivery_id',
    nameField: 'delivery_name',
    getQueryKey: () => deliveryMethodsKeys.lists()
  },
  {
    idField: 'requirement_id',
    nameField: 'requirement_name',
    getQueryKey: () => requirementKeys.lists()
  },
  {
    idField: 'department_id',
    nameField: 'department_name',
    getQueryKey: () => departmentKeys.lists()
  },
  { idField: 'people_id', nameField: 'people_name', getQueryKey: () => peopleKeys.lists() }
] as const

function invalidatePendingRelationCaches(payload: IncomingDocumentSavePayload): void {
  for (const relation of RELATION_CACHE_KEYS) {
    const idValue = payload[relation.idField]
    const hasId = typeof idValue === 'number' && idValue > 0
    const rawLabel = payload[relation.nameField]
    if (!hasId && typeof rawLabel === 'string' && rawLabel.trim().length > 0) {
      queryClient.invalidateQueries({ queryKey: relation.getQueryKey() })
    }
  }
}

export function useIncomingDocuments(
  params?: DocumentListParams
): UseQueryResult<QueryPagination<IncomingDocumentsData>> {
  return useQuery({
    queryKey: incomingDocumentsKeys.list(params),
    queryFn: () =>
      window.api.incomingDocuments.getAll(params) as Promise<
        QueryPagination<IncomingDocumentsData>
      >,
    placeholderData: (previousData) => previousData
  })
}

export function useIncomingDocument(id: number): UseQueryResult<IncomingDocumentsData | undefined> {
  return useQuery({
    queryKey: incomingDocumentsKeys.detail(id),
    queryFn: () =>
      window.api.incomingDocuments.getOne(id) as Promise<IncomingDocumentsData | undefined>,
    enabled: !!id
  })
}

export function useCreateIncomingDocument(): UseMutationResult<
  IncomingDocumentsData | undefined,
  Error,
  Omit<IncomingDocumentsData, 'id' | 'created_at'>
> {
  return useMutation({
    mutationFn: (data: Omit<IncomingDocumentsData, 'id' | 'created_at'>) =>
      window.api.incomingDocuments.create(data) as Promise<IncomingDocumentsData | undefined>,
    onSuccess: (_createdData, variables) => {
      queryClient.invalidateQueries({ queryKey: incomingDocumentsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: statisticsKeys.all })
      invalidatePendingRelationCaches(variables)
    }
  })
}

export function useUpdateIncomingDocument(): UseMutationResult<
  IncomingDocumentsData | undefined,
  Error,
  { id: number; data: IncomingDocumentSavePayload }
> {
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: IncomingDocumentSavePayload }) =>
      window.api.incomingDocuments.update(id, data) as Promise<IncomingDocumentsData | undefined>,
    onSuccess: (updatedData, variables) => {
      queryClient.invalidateQueries({ queryKey: incomingDocumentsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: statisticsKeys.all })
      queryClient.setQueryData(incomingDocumentsKeys.detail(variables.id), updatedData)
      invalidatePendingRelationCaches(variables.data)
    }
  })
}

export function useDeleteIncomingDocument(): UseMutationResult<
  { success: boolean; id: number },
  Error,
  number
> {
  return useMutation({
    mutationFn: (id: number) =>
      window.api.incomingDocuments.deleteOne(id) as Promise<{ success: boolean; id: number }>,
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: incomingDocumentsKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: incomingDocumentsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: statisticsKeys.all })
    }
  })
}

export function useDeleteManyIncomingDocuments(): UseMutationResult<
  { success: boolean; count: number },
  Error,
  number[]
> {
  return useMutation({
    mutationFn: (ids: number[]) =>
      window.api.incomingDocuments.deleteMany(ids) as Promise<{ success: boolean; count: number }>,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: incomingDocumentsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: statisticsKeys.all })
    }
  })
}
