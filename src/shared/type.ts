import { type DepartmentFormValues } from '../renderer/src/schemas/department'
import { type DocumentTypeFormValues } from '../renderer/src/schemas/document-type'
import { type UrgencyLevelsFormValues } from '../renderer/src/schemas/urgency-levels'
import { type ConfidentialityLevelsFormValues } from '../renderer/src/schemas/confidentiality-levels'
import { type DeliveryMethodsFormValues } from '../renderer/src/schemas/delivery-methods'
import { type PeopleFormValues } from '../renderer/src/schemas/people'
import { type PartnersFormValues } from '../renderer/src/schemas/partners'
import { type IncomingDocumentsFormValues } from '../renderer/src/schemas/incoming-documents'
import { type OutgoingDocumentsFormValues } from '../renderer/src/schemas/outgoing-documents'
import { type RequirementFormValues } from '../renderer/src/schemas/requirement'

export type QueryPagination<T> = {
  data: T[]
  pagination: {
    limit: number
    page: number
    total: number
    totalPages: number
  }
}

export type DocumentListParams = {
  page?: number
  limit?: number
  keyword?: string
  filters?: Array<{ field: string; value: string }>
}

export interface DepartmentData extends DepartmentFormValues {
  id?: number
  created_at?: string
  delete_at?: string | null
}

export interface DocumentTypeData extends DocumentTypeFormValues {
  id?: number
  created_at?: string
  delete_at?: string | null
}

export interface UrgencyLevelsData extends UrgencyLevelsFormValues {
  id?: number
  created_at?: string
  deleted_at?: string | null
}

export interface ConfidentialityLevelsData extends ConfidentialityLevelsFormValues {
  id?: number
  created_at?: string
  deleted_at?: string | null
}

export interface DeliveryMethodsData extends DeliveryMethodsFormValues {
  id?: number
  created_at?: string
  deleted_at?: string | null
}

export interface PeopleData extends Omit<PeopleFormValues, 'is_signer' | 'is_active'> {
  id?: number
  is_signer: boolean | number
  is_active: boolean | number
  created_at?: string
  deleted_at?: string | null
}

export interface PartnersData extends PartnersFormValues {
  id?: number
  created_at?: string
  deleted_at?: string | null
}

export interface RequirementData extends RequirementFormValues {
  id?: number
  created_at?: string
  deleted_at?: string | null
}

export interface IncomingDocumentsData extends IncomingDocumentsFormValues {
  id?: number
  created_at?: string | null
}

export interface OutgoingDocumentsData extends OutgoingDocumentsFormValues {
  id?: number
  created_at?: string | null
}

export interface DocumentStatisticsParams {
  year?: number | null
  departmentId?: number | null
}

export interface MonthlyDocumentStat {
  month: number
  label: string
  incoming: number
  outgoing: number
}

export interface StatusStatItem {
  key: string
  label: string
  count: number
}

export interface DepartmentDocumentStat {
  departmentId: number | null
  name: string
  incoming: number
  outgoing: number
  total: number
  overdue: number
  completed: number
}

export interface DocumentTypeStat {
  typeId: number | null
  name: string
  incoming: number
  outgoing: number
  total: number
}

export interface DocumentStatisticsData {
  availableYears: number[]
  summary: {
    totalIncoming: number
    totalOutgoing: number
    incomingCompleted: number
    incomingOverdue: number
    incomingDueSoon: number
    incomingInProgress: number
    incomingUnassigned: number
    outgoingSent: number
    outgoingUnsent: number
    outgoingUnnumbered: number
  }
  monthlyTrend: MonthlyDocumentStat[]
  incomingStatus: StatusStatItem[]
  outgoingStatus: StatusStatItem[]
  byDepartment: DepartmentDocumentStat[]
  byDocumentType: DocumentTypeStat[]
}

export type DatabaseImportMode = 'merge' | 'overwrite'

export interface DatabaseMergeEntityStats {
  added: number
  skipped: number
  restored: number
}

export interface DatabaseMergeSummary {
  incomingDocuments: DatabaseMergeEntityStats
  outgoingDocuments: DatabaseMergeEntityStats
  categories: {
    departments: DatabaseMergeEntityStats
    partners: DatabaseMergeEntityStats
    people: DatabaseMergeEntityStats
    documentTypes: DatabaseMergeEntityStats
    urgencyLevels: DatabaseMergeEntityStats
    confidentialityLevels: DatabaseMergeEntityStats
    deliveryMethods: DatabaseMergeEntityStats
    requirements: DatabaseMergeEntityStats
  }
  totals: {
    added: number
    skipped: number
    restored: number
  }
}

export type DbActionResult =
  | {
      success: true
      path?: string
      filePath?: string
      mode?: DatabaseImportMode
      summary?: DatabaseMergeSummary
    }
  | { success: false; canceled?: boolean; error?: string }
