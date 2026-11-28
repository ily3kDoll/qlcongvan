import type { SearchableInputOption } from '@/components/ui/searchable-input-group'

export const toOptions = <T extends { id?: number }>(
  items: T[],
  getLabel: (item: T) => string
): SearchableInputOption[] =>
  items.flatMap((item) =>
    typeof item.id === 'number' ? [{ label: getLabel(item), value: item.id }] : []
  )
