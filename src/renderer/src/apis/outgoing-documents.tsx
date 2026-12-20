import { queryClient } from '@/lib/utils'
import {
  useMutation,
  useQuery,
  type UseMutationResult,
  type UseQueryResult
} from '@tanstack/react-query'
import { DocumentListParams, OutgoingDocumentsData, QueryPagination } from '@shared/type'
import { confidentialityLevelsKeys } from './confidentiality-levels'
import { deliveryMethodsKeys } from './delivery-methods'
import { departmentKeys } from './department'
import { documentTypeKeys } from './document-type'
import { peopleKeys } from './people'
import { statisticsKeys } from './statistics'
import { urgencyLevelsKeys } from './urgency-levels'

export const outgoingDocumentsKeys = {
  all: ['outgoing-documents'] as const,
  lists: () => [...outgoingDocumentsKeys.all, 'list'] as const,
  list: (params?: DocumentListParams) => [...outgoingDocumentsKeys.lists(), params] as const,
  details: () => [...outgoingDocumentsKeys.all, 'detail'] as const,
  detail: (id: number) => [...outgoingDocumentsKeys.details(), id] as const
}

type OutgoingDocumentSavePayload = Partial<Omit<OutgoingDocumentsData, 'id' | 'created_at'>>

const RELATION_CACHE_KEYS = [
  { idField: 'type_id', nameField: 'type_name', getQueryKey: () => documentTypeKeys.lists() },
  {
    idField: 'department_id',
    nameField: 'department_name',
    getQueryKey: () => departmentKeys.lists()
  },
  { idField: 'nguoi_ky_id', nameField: 'signer_name', getQueryKey: () => peopleKeys.lists() },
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
  }
] as const

function invalidatePendingRelationCaches(payload: OutgoingDocumentSavePayload): void {
  for (const relation of RELATION_CACHE_KEYS) {
    const idValue = payload[relation.idField]
    const hasId = typeof idValue === 'number' && idValue > 0
    const rawLabel = payload[relation.nameField]
    if (!hasId && typeof rawLabel === 'string' && rawLabel.trim().length > 0) {
      queryClient.invalidateQueries({ queryKey: relation.getQueryKey() })
    }
  }
}

export function useOutgoingDocuments(
  params?: DocumentListParams
): UseQueryResult<QueryPagination<OutgoingDocumentsData>> {
  return useQuery({
    queryKey: outgoingDocumentsKeys.list(params),
    queryFn: () =>
      window.api.outgoingDocuments.getAll(params) as Promise<
        QueryPagination<OutgoingDocumentsData>
      >,
    placeholderData: (previousData) => previousData
  })
}

export function useOutgoingDocument(id: number): UseQueryResult<OutgoingDocumentsData | undefined> {
  return useQuery({
    queryKey: outgoingDocumentsKeys.detail(id),
    queryFn: () =>
      window.api.outgoingDocuments.getOne(id) as Promise<OutgoingDocumentsData | undefined>,
    enabled: !!id
  })
}

export function useCreateOutgoingDocument(): UseMutationResult<
  OutgoingDocumentsData | undefined,
  Error,
  Omit<OutgoingDocumentsData, 'id' | 'created_at'>
> {
  return useMutation({
    mutationFn: (data: Omit<OutgoingDocumentsData, 'id' | 'created_at'>) =>
      window.api.outgoingDocuments.create(data) as Promise<OutgoingDocumentsData | undefined>,
    onSuccess: (_createdData, variables) => {
      queryClient.invalidateQueries({ queryKey: outgoingDocumentsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: statisticsKeys.all })
      invalidatePendingRelationCaches(variables)
    }
  })
}

export function useUpdateOutgoingDocument(): UseMutationResult<
  OutgoingDocumentsData | undefined,
  Error,
  { id: number; data: OutgoingDocumentSavePayload }
> {
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: OutgoingDocumentSavePayload }) =>
      window.api.outgoingDocuments.update(id, data) as Promise<OutgoingDocumentsData | undefined>,
    onSuccess: (updatedData, variables) => {
      queryClient.invalidateQueries({ queryKey: outgoingDocumentsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: statisticsKeys.all })
      queryClient.setQueryData(outgoingDocumentsKeys.detail(variables.id), updatedData)
      invalidatePendingRelationCaches(variables.data)
    }
  })
}

export function useDeleteOutgoingDocument(): UseMutationResult<
  { success: boolean; id: number },
  Error,
  number
> {
  return useMutation({
    mutationFn: (id: number) =>
      window.api.outgoingDocuments.deleteOne(id) as Promise<{ success: boolean; id: number }>,
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: outgoingDocumentsKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: outgoingDocumentsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: statisticsKeys.all })
    }
  })
}

export function useDeleteManyOutgoingDocuments(): UseMutationResult<
  { success: boolean; count: number },
  Error,
  number[]
> {
  return useMutation({
    mutationFn: (ids: number[]) =>
      window.api.outgoingDocuments.deleteMany(ids) as Promise<{ success: boolean; count: number }>,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: outgoingDocumentsKeys.lists() })
      queryClient.invalidateQueries({ queryKey: statisticsKeys.all })
    }
  })
}
