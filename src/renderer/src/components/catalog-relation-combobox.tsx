import { createContext, use, useCallback, useMemo, useState } from 'react'
import type { JSX, ReactNode } from 'react'
import { useConfidentialityLevels } from '@/apis/confidentiality-levels'
import { useDeliveryMethods } from '@/apis/delivery-methods'
import { useDepartments } from '@/apis/department'
import { useDocumentTypes } from '@/apis/document-type'
import { usePartners } from '@/apis/partners'
import { usePeople } from '@/apis/people'
import { useRequirements } from '@/apis/requirement'
import { useUrgencyLevels } from '@/apis/urgency-levels'
import {
  RelationCombobox,
  type RelationComboboxOption,
  type RelationComboboxProps,
  type RelationComboboxValue
} from '@/components/ui/relation-combobox'
import { resolveUrgencyColor } from '@shared/urgency-color'

const CATALOG_LIST_PARAMS = { page: 1, limit: 1000 }

type CatalogKey =
  | 'partners'
  | 'documentTypes'
  | 'urgencyLevels'
  | 'confidentialityLevels'
  | 'deliveryMethods'
  | 'requirements'
  | 'departments'
  | 'people'

interface CatalogSlice {
  options: RelationComboboxOption[]
  isLoading: boolean
  isError: boolean
  request: () => void
}

interface UrgencyCatalogSlice extends CatalogSlice {
  daysByUrgencyId: Map<number, number>
  colorByUrgencyId: Map<number, string | null>
}

interface PeopleCatalogSlice extends CatalogSlice {
  departmentByPersonId: Map<number, number | null>
  isSignerByPersonId: Map<number, boolean>
}

interface CatalogRelationContextValue {
  partners: CatalogSlice
  documentTypes: CatalogSlice
  urgencyLevels: UrgencyCatalogSlice
  confidentialityLevels: CatalogSlice
  deliveryMethods: CatalogSlice
  requirements: CatalogSlice
  departments: CatalogSlice
  people: PeopleCatalogSlice
}

const CatalogRelationContext = createContext<CatalogRelationContextValue | null>(null)

function useCatalogRelationContext(): CatalogRelationContextValue {
  const ctx = use(CatalogRelationContext)
  if (!ctx) {
    throw new Error('Catalog relation inputs must be rendered inside CatalogRelationProvider')
  }
  return ctx
}

const INITIAL_REQUESTED: Record<CatalogKey, boolean> = {
  partners: false,
  documentTypes: false,
  urgencyLevels: false,
  confidentialityLevels: false,
  deliveryMethods: false,
  requirements: false,
  departments: false,
  people: false
}

export function CatalogRelationProvider({ children }: { children: ReactNode }): JSX.Element {
  const [requested, setRequested] = useState<Record<CatalogKey, boolean>>(INITIAL_REQUESTED)

  const requestCatalog = useCallback((key: CatalogKey): void => {
    setRequested((current) => (current[key] ? current : { ...current, [key]: true }))
  }, [])

  const partnersQuery = usePartners(CATALOG_LIST_PARAMS, { enabled: requested.partners })
  const documentTypesQuery = useDocumentTypes(CATALOG_LIST_PARAMS, {
    enabled: requested.documentTypes
  })
  const urgencyQuery = useUrgencyLevels(CATALOG_LIST_PARAMS, { enabled: requested.urgencyLevels })
  const confidentialityQuery = useConfidentialityLevels(CATALOG_LIST_PARAMS, {
    enabled: requested.confidentialityLevels
  })
  const deliveryQuery = useDeliveryMethods(CATALOG_LIST_PARAMS, {
    enabled: requested.deliveryMethods
  })
  const requirementsQuery = useRequirements(CATALOG_LIST_PARAMS, {
    enabled: requested.requirements
  })
  const departmentsQuery = useDepartments(CATALOG_LIST_PARAMS, { enabled: requested.departments })
  const peopleQuery = usePeople(CATALOG_LIST_PARAMS, { enabled: requested.people })

  const partnersOptions = useMemo<RelationComboboxOption[]>(
    () =>
      (partnersQuery.data?.data ?? []).flatMap((item) =>
        typeof item.id === 'number' ? [{ id: item.id, label: item.ten }] : []
      ),
    [partnersQuery.data?.data]
  )

  const documentTypeOptions = useMemo<RelationComboboxOption[]>(
    () =>
      (documentTypesQuery.data?.data ?? []).flatMap((item) =>
        typeof item.id === 'number'
          ? [
              {
                id: item.id,
                label: item.ten_loai,
                description: item.viet_tat ? `Viết tắt: ${item.viet_tat}` : undefined
              }
            ]
          : []
      ),
    [documentTypesQuery.data?.data]
  )

  const { urgencyOptions, daysByUrgencyId, colorByUrgencyId } = useMemo(() => {
    const options: RelationComboboxOption[] = []
    const daysMap = new Map<number, number>()
    const colorMap = new Map<number, string | null>()
    for (const item of urgencyQuery.data?.data ?? []) {
      if (typeof item.id !== 'number') continue
      const resolvedColor = resolveUrgencyColor(item.mau_sac, item.so_ngay_xu_ly)
      options.push({
        id: item.id,
        label: item.do_khan,
        description: `${item.so_ngay_xu_ly} ngày xử lý`,
        color: resolvedColor ?? undefined
      })
      daysMap.set(item.id, item.so_ngay_xu_ly)
      colorMap.set(item.id, resolvedColor)
    }
    return {
      urgencyOptions: options,
      daysByUrgencyId: daysMap,
      colorByUrgencyId: colorMap
    }
  }, [urgencyQuery.data?.data])

  const confidentialityOptions = useMemo<RelationComboboxOption[]>(
    () =>
      (confidentialityQuery.data?.data ?? []).flatMap((item) =>
        typeof item.id === 'number' ? [{ id: item.id, label: item.do_mat }] : []
      ),
    [confidentialityQuery.data?.data]
  )

  const deliveryOptions = useMemo<RelationComboboxOption[]>(
    () =>
      (deliveryQuery.data?.data ?? []).flatMap((item) =>
        typeof item.id === 'number' ? [{ id: item.id, label: item.hinh_thuc }] : []
      ),
    [deliveryQuery.data?.data]
  )

  const requirementOptions = useMemo<RelationComboboxOption[]>(
    () =>
      (requirementsQuery.data?.data ?? []).flatMap((item) =>
        typeof item.id === 'number' ? [{ id: item.id, label: item.ten }] : []
      ),
    [requirementsQuery.data?.data]
  )

  const departmentOptions = useMemo<RelationComboboxOption[]>(
    () =>
      (departmentsQuery.data?.data ?? []).flatMap((item) =>
        typeof item.id === 'number'
          ? [
              {
                id: item.id,
                label: item.ten_don_vi,
                description: item.viet_tat || undefined
              }
            ]
          : []
      ),
    [departmentsQuery.data?.data]
  )

  const { peopleOptions, departmentByPersonId, isSignerByPersonId } = useMemo(() => {
    const options: RelationComboboxOption[] = []
    const deptMap = new Map<number, number | null>()
    const signerMap = new Map<number, boolean>()
    for (const item of peopleQuery.data?.data ?? []) {
      if (typeof item.id !== 'number') continue
      const isSigner = Boolean(item.is_signer)
      options.push({
        id: item.id,
        label: item.ho_ten,
        description: item.chuc_vu || undefined
      })
      deptMap.set(item.id, item.department_id ?? null)
      signerMap.set(item.id, isSigner)
    }
    return {
      peopleOptions: options,
      departmentByPersonId: deptMap,
      isSignerByPersonId: signerMap
    }
  }, [peopleQuery.data?.data])

  const value = useMemo<CatalogRelationContextValue>(
    () => ({
      partners: {
        options: partnersOptions,
        isLoading: requested.partners && partnersQuery.isPending,
        isError: partnersQuery.isError,
        request: () => requestCatalog('partners')
      },
      documentTypes: {
        options: documentTypeOptions,
        isLoading: requested.documentTypes && documentTypesQuery.isPending,
        isError: documentTypesQuery.isError,
        request: () => requestCatalog('documentTypes')
      },
      urgencyLevels: {
        options: urgencyOptions,
        daysByUrgencyId,
        colorByUrgencyId,
        isLoading: requested.urgencyLevels && urgencyQuery.isPending,
        isError: urgencyQuery.isError,
        request: () => requestCatalog('urgencyLevels')
      },
      confidentialityLevels: {
        options: confidentialityOptions,
        isLoading: requested.confidentialityLevels && confidentialityQuery.isPending,
        isError: confidentialityQuery.isError,
        request: () => requestCatalog('confidentialityLevels')
      },
      deliveryMethods: {
        options: deliveryOptions,
        isLoading: requested.deliveryMethods && deliveryQuery.isPending,
        isError: deliveryQuery.isError,
        request: () => requestCatalog('deliveryMethods')
      },
      requirements: {
        options: requirementOptions,
        isLoading: requested.requirements && requirementsQuery.isPending,
        isError: requirementsQuery.isError,
        request: () => requestCatalog('requirements')
      },
      departments: {
        options: departmentOptions,
        isLoading: requested.departments && departmentsQuery.isPending,
        isError: departmentsQuery.isError,
        request: () => requestCatalog('departments')
      },
      people: {
        options: peopleOptions,
        departmentByPersonId,
        isSignerByPersonId,
        isLoading: requested.people && peopleQuery.isPending,
        isError: peopleQuery.isError,
        request: () => requestCatalog('people')
      }
    }),
    [
      partnersOptions,
      requested.partners,
      partnersQuery.isPending,
      partnersQuery.isError,
      documentTypeOptions,
      requested.documentTypes,
      documentTypesQuery.isPending,
      documentTypesQuery.isError,
      urgencyOptions,
      daysByUrgencyId,
      colorByUrgencyId,
      requested.urgencyLevels,
      urgencyQuery.isPending,
      urgencyQuery.isError,
      confidentialityOptions,
      requested.confidentialityLevels,
      confidentialityQuery.isPending,
      confidentialityQuery.isError,
      deliveryOptions,
      requested.deliveryMethods,
      deliveryQuery.isPending,
      deliveryQuery.isError,
      requirementOptions,
      requested.requirements,
      requirementsQuery.isPending,
      requirementsQuery.isError,
      departmentOptions,
      requested.departments,
      departmentsQuery.isPending,
      departmentsQuery.isError,
      peopleOptions,
      departmentByPersonId,
      isSignerByPersonId,
      requested.people,
      peopleQuery.isPending,
      peopleQuery.isError,
      requestCatalog
    ]
  )

  return <CatalogRelationContext value={value}>{children}</CatalogRelationContext>
}

type CatalogRelationInputProps = Omit<
  RelationComboboxProps,
  'options' | 'isLoading' | 'isError' | 'onOpenOptions' | 'maxLength'
>

export function PartnerRelationInput(props: CatalogRelationInputProps): JSX.Element {
  const { partners } = useCatalogRelationContext()
  return (
    <RelationCombobox
      {...props}
      maxLength={200}
      options={partners.options}
      isLoading={partners.isLoading}
      isError={partners.isError}
      onOpenOptions={partners.request}
    />
  )
}

export function DocumentTypeRelationInput(props: CatalogRelationInputProps): JSX.Element {
  const { documentTypes } = useCatalogRelationContext()
  return (
    <RelationCombobox
      {...props}
      options={documentTypes.options}
      isLoading={documentTypes.isLoading}
      isError={documentTypes.isError}
      onOpenOptions={documentTypes.request}
    />
  )
}

export interface UrgencyRelationValue extends RelationComboboxValue {
  days?: number | null
  color?: string | null
}

type UrgencyRelationInputProps = Omit<CatalogRelationInputProps, 'onValueChange'> & {
  onValueChange: (value: UrgencyRelationValue) => void
}

export function UrgencyRelationInput({
  onValueChange,
  ...props
}: UrgencyRelationInputProps): JSX.Element {
  const { urgencyLevels } = useCatalogRelationContext()

  const handleValueChange = useCallback(
    (next: RelationComboboxValue): void => {
      if (next.id !== null) {
        onValueChange({
          ...next,
          days: urgencyLevels.daysByUrgencyId.get(next.id) ?? null,
          color: urgencyLevels.colorByUrgencyId.get(next.id) ?? null
        })
        return
      }
      onValueChange({ ...next, days: null, color: null })
    },
    [onValueChange, urgencyLevels.daysByUrgencyId, urgencyLevels.colorByUrgencyId]
  )

  return (
    <RelationCombobox
      {...props}
      maxLength={50}
      options={urgencyLevels.options}
      isLoading={urgencyLevels.isLoading}
      isError={urgencyLevels.isError}
      onOpenOptions={urgencyLevels.request}
      onValueChange={handleValueChange}
    />
  )
}

export function ConfidentialityRelationInput(props: CatalogRelationInputProps): JSX.Element {
  const { confidentialityLevels } = useCatalogRelationContext()
  return (
    <RelationCombobox
      {...props}
      maxLength={50}
      options={confidentialityLevels.options}
      isLoading={confidentialityLevels.isLoading}
      isError={confidentialityLevels.isError}
      onOpenOptions={confidentialityLevels.request}
    />
  )
}

export function DeliveryMethodRelationInput(props: CatalogRelationInputProps): JSX.Element {
  const { deliveryMethods } = useCatalogRelationContext()
  return (
    <RelationCombobox
      {...props}
      maxLength={50}
      options={deliveryMethods.options}
      isLoading={deliveryMethods.isLoading}
      isError={deliveryMethods.isError}
      onOpenOptions={deliveryMethods.request}
    />
  )
}

export function RequirementRelationInput(props: CatalogRelationInputProps): JSX.Element {
  const { requirements } = useCatalogRelationContext()
  return (
    <RelationCombobox
      {...props}
      maxLength={200}
      options={requirements.options}
      isLoading={requirements.isLoading}
      isError={requirements.isError}
      onOpenOptions={requirements.request}
    />
  )
}

export function DepartmentRelationInput(props: CatalogRelationInputProps): JSX.Element {
  const { departments } = useCatalogRelationContext()
  return (
    <RelationCombobox
      {...props}
      maxLength={150}
      options={departments.options}
      isLoading={departments.isLoading}
      isError={departments.isError}
      onOpenOptions={departments.request}
    />
  )
}

export function PeopleRelationInput({
  preferredDepartmentId,
  ...props
}: CatalogRelationInputProps & { preferredDepartmentId?: number | null }): JSX.Element {
  const { people } = useCatalogRelationContext()

  const sortedOptions = useMemo(() => {
    if (!preferredDepartmentId) return people.options
    return people.options.toSorted((a, b) => {
      const aMatch = people.departmentByPersonId.get(a.id) === preferredDepartmentId ? 0 : 1
      const bMatch = people.departmentByPersonId.get(b.id) === preferredDepartmentId ? 0 : 1
      return aMatch - bMatch
    })
  }, [people.options, people.departmentByPersonId, preferredDepartmentId])

  return (
    <RelationCombobox
      {...props}
      maxLength={100}
      options={sortedOptions}
      isLoading={people.isLoading}
      isError={people.isError}
      onOpenOptions={people.request}
    />
  )
}

export function SignerRelationInput({
  preferredDepartmentId,
  ...props
}: CatalogRelationInputProps & { preferredDepartmentId?: number | null }): JSX.Element {
  const { people } = useCatalogRelationContext()

  const sortedOptions = useMemo(() => {
    const decorated = people.options.map((option) => {
      const isSigner = people.isSignerByPersonId.get(option.id) ?? false
      if (!isSigner) return option
      return {
        ...option,
        description: option.description ? `${option.description} · Người ký` : 'Người ký'
      }
    })

    return decorated.toSorted((a, b) => {
      const aSigner = people.isSignerByPersonId.get(a.id) ? 0 : 1
      const bSigner = people.isSignerByPersonId.get(b.id) ? 0 : 1
      if (aSigner !== bSigner) return aSigner - bSigner

      if (preferredDepartmentId) {
        const aDept = people.departmentByPersonId.get(a.id) === preferredDepartmentId ? 0 : 1
        const bDept = people.departmentByPersonId.get(b.id) === preferredDepartmentId ? 0 : 1
        if (aDept !== bDept) return aDept - bDept
      }

      return 0
    })
  }, [
    people.options,
    people.isSignerByPersonId,
    people.departmentByPersonId,
    preferredDepartmentId
  ])

  return (
    <RelationCombobox
      {...props}
      maxLength={100}
      options={sortedOptions}
      isLoading={people.isLoading}
      isError={people.isError}
      onOpenOptions={people.request}
    />
  )
}
