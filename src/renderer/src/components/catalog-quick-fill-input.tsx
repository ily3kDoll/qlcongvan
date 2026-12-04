import { useMemo, useState } from 'react'
import type { JSX } from 'react'
import { usePartners } from '@/apis/partners'
import { useDocumentTypes } from '@/apis/document-type'
import { useUrgencyLevels } from '@/apis/urgency-levels'
import { useConfidentialityLevels } from '@/apis/confidentiality-levels'
import { useDeliveryMethods } from '@/apis/delivery-methods'
import { useRequirements } from '@/apis/requirement'
import { useDepartments } from '@/apis/department'
import { usePeople } from '@/apis/people'
import {
  QuickFillInput,
  type QuickFillInputProps,
  type QuickFillSuggestion
} from '@/components/ui/quick-fill-input'

const CATALOG_LIST_PARAMS = { page: 1, limit: 1000 }

type CatalogQuickFillProps = Omit<
  QuickFillInputProps,
  'suggestions' | 'isLoading' | 'isError' | 'onOpenSuggestions'
>

function useLazyTrigger(): [boolean, () => void] {
  const [requested, setRequested] = useState(false)
  const trigger = (): void => {
    if (!requested) setRequested(true)
  }
  return [requested, trigger]
}

export function PartnerQuickFillInput(props: CatalogQuickFillProps): JSX.Element {
  const [enabled, trigger] = useLazyTrigger()
  const query = usePartners(CATALOG_LIST_PARAMS, { enabled })
  const suggestions = useMemo<QuickFillSuggestion[]>(
    () => (query.data?.data ?? []).map((item) => ({ label: item.ten, value: item.ten })),
    [query.data?.data]
  )
  return (
    <QuickFillInput
      {...props}
      suggestions={suggestions}
      isLoading={enabled && query.isPending}
      isError={query.isError}
      onOpenSuggestions={trigger}
    />
  )
}

export function DocumentTypeQuickFillInput(props: CatalogQuickFillProps): JSX.Element {
  const [enabled, trigger] = useLazyTrigger()
  const query = useDocumentTypes(CATALOG_LIST_PARAMS, { enabled })
  const suggestions = useMemo<QuickFillSuggestion[]>(
    () => (query.data?.data ?? []).map((item) => ({ label: item.ten_loai, value: item.ten_loai })),
    [query.data?.data]
  )
  return (
    <QuickFillInput
      {...props}
      suggestions={suggestions}
      isLoading={enabled && query.isPending}
      isError={query.isError}
      onOpenSuggestions={trigger}
    />
  )
}

export function UrgencyQuickFillInput(props: CatalogQuickFillProps): JSX.Element {
  const [enabled, trigger] = useLazyTrigger()
  const query = useUrgencyLevels(CATALOG_LIST_PARAMS, { enabled })
  const suggestions = useMemo<QuickFillSuggestion[]>(
    () => (query.data?.data ?? []).map((item) => ({ label: item.do_khan, value: item.do_khan })),
    [query.data?.data]
  )
  return (
    <QuickFillInput
      {...props}
      suggestions={suggestions}
      isLoading={enabled && query.isPending}
      isError={query.isError}
      onOpenSuggestions={trigger}
    />
  )
}

export function ConfidentialityQuickFillInput(props: CatalogQuickFillProps): JSX.Element {
  const [enabled, trigger] = useLazyTrigger()
  const query = useConfidentialityLevels(CATALOG_LIST_PARAMS, { enabled })
  const suggestions = useMemo<QuickFillSuggestion[]>(
    () => (query.data?.data ?? []).map((item) => ({ label: item.do_mat, value: item.do_mat })),
    [query.data?.data]
  )
  return (
    <QuickFillInput
      {...props}
      suggestions={suggestions}
      isLoading={enabled && query.isPending}
      isError={query.isError}
      onOpenSuggestions={trigger}
    />
  )
}

export function DeliveryMethodQuickFillInput(props: CatalogQuickFillProps): JSX.Element {
  const [enabled, trigger] = useLazyTrigger()
  const query = useDeliveryMethods(CATALOG_LIST_PARAMS, { enabled })
  const suggestions = useMemo<QuickFillSuggestion[]>(
    () =>
      (query.data?.data ?? []).map((item) => ({ label: item.hinh_thuc, value: item.hinh_thuc })),
    [query.data?.data]
  )
  return (
    <QuickFillInput
      {...props}
      suggestions={suggestions}
      isLoading={enabled && query.isPending}
      isError={query.isError}
      onOpenSuggestions={trigger}
    />
  )
}

export function RequirementQuickFillInput(props: CatalogQuickFillProps): JSX.Element {
  const [enabled, trigger] = useLazyTrigger()
  const query = useRequirements(CATALOG_LIST_PARAMS, { enabled })
  const suggestions = useMemo<QuickFillSuggestion[]>(
    () => (query.data?.data ?? []).map((item) => ({ label: item.ten, value: item.ten })),
    [query.data?.data]
  )
  return (
    <QuickFillInput
      {...props}
      suggestions={suggestions}
      isLoading={enabled && query.isPending}
      isError={query.isError}
      onOpenSuggestions={trigger}
    />
  )
}

export function DepartmentQuickFillInput(props: CatalogQuickFillProps): JSX.Element {
  const [enabled, trigger] = useLazyTrigger()
  const query = useDepartments(CATALOG_LIST_PARAMS, { enabled })
  const suggestions = useMemo<QuickFillSuggestion[]>(
    () =>
      (query.data?.data ?? []).map((item) => ({ label: item.ten_don_vi, value: item.ten_don_vi })),
    [query.data?.data]
  )
  return (
    <QuickFillInput
      {...props}
      suggestions={suggestions}
      isLoading={enabled && query.isPending}
      isError={query.isError}
      onOpenSuggestions={trigger}
    />
  )
}

export function PeopleQuickFillInput(props: CatalogQuickFillProps): JSX.Element {
  const [enabled, trigger] = useLazyTrigger()
  const query = usePeople(CATALOG_LIST_PARAMS, { enabled })
  const suggestions = useMemo<QuickFillSuggestion[]>(
    () =>
      (query.data?.data ?? []).map((item) => ({
        label: item.chuc_vu ? `${item.ho_ten} (${item.chuc_vu})` : item.ho_ten,
        value: item.ho_ten
      })),
    [query.data?.data]
  )
  return (
    <QuickFillInput
      {...props}
      suggestions={suggestions}
      isLoading={enabled && query.isPending}
      isError={query.isError}
      onOpenSuggestions={trigger}
    />
  )
}
