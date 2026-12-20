import { createContext, use, useId, useMemo, useRef, useState } from 'react'
import type { JSX, KeyboardEvent, ReactNode } from 'react'
import { Check, ChevronDown, Loader2, Plus, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from '@/components/ui/input-group'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { hexToRgba, isValidHexColor } from '@shared/urgency-color'

export interface RelationComboboxValue {
  id: number | null
  label: string | null
}

export interface RelationComboboxOption {
  id: number
  label: string
  description?: string
  color?: string
}

interface RelationComboboxContextValue {
  state: {
    open: boolean
    inputValue: string
    highlightedIndex: number
    value: RelationComboboxValue
    options: RelationComboboxOption[]
    filteredOptions: RelationComboboxOption[]
    exactMatch: RelationComboboxOption | undefined
    activeColor: string | null
    isPendingCreate: boolean
    isLoading: boolean
    isError: boolean
    invalid: boolean
    disabled: boolean
    maxLength?: number
  }
  actions: {
    openMenu: () => void
    closeMenu: () => void
    toggleMenu: () => void
    handleInputChange: (nextText: string) => void
    handleSelectOption: (option: RelationComboboxOption) => void
    handleConfirmNew: () => void
    handleClear: () => void
    handleBlur: () => void
    handleKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
    setHighlightedIndex: (index: number) => void
  }
  meta: {
    inputId: string
    listboxId: string
    name?: string
    ariaLabel?: string
    placeholder: string
  }
}

const RelationComboboxContext = createContext<RelationComboboxContextValue | null>(null)

function useRelationComboboxContext(): RelationComboboxContextValue {
  const ctx = use(RelationComboboxContext)
  if (!ctx) {
    throw new Error('RelationCombobox subcomponents must be used within RelationCombobox.Root')
  }
  return ctx
}

function normalizeText(value: string): string {
  return value.trim().toLocaleLowerCase()
}

export interface RelationComboboxRootProps {
  id?: string
  name?: string
  'aria-label'?: string
  value: RelationComboboxValue
  onValueChange: (value: RelationComboboxValue) => void
  onBlur?: () => void
  onOpenOptions?: () => void
  options: RelationComboboxOption[]
  isLoading?: boolean
  isError?: boolean
  placeholder?: string
  invalid?: boolean
  disabled?: boolean
  maxLength?: number
  accentColor?: string | null
  className?: string
  children: ReactNode
}

function RelationComboboxRoot({
  id,
  name,
  'aria-label': ariaLabel,
  value,
  onValueChange,
  onBlur,
  onOpenOptions,
  options,
  isLoading = false,
  isError = false,
  placeholder = 'Chọn hoặc nhập mới…',
  invalid = false,
  disabled = false,
  maxLength,
  accentColor,
  className,
  children
}: RelationComboboxRootProps): JSX.Element {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const listboxId = `${inputId}-listbox`

  const [open, setOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)

  const optionIndex = useMemo(() => {
    const byId = new Map<number, RelationComboboxOption>()
    const byNormalizedLabel = new Map<string, RelationComboboxOption>()
    for (const option of options) {
      byId.set(option.id, option)
      const normalized = normalizeText(option.label)
      if (!byNormalizedLabel.has(normalized)) {
        byNormalizedLabel.set(normalized, option)
      }
    }
    return { byId, byNormalizedLabel }
  }, [options])

  const selectedOption = value.id !== null ? optionIndex.byId.get(value.id) : undefined
  const inputValue = value.label ?? selectedOption?.label ?? ''
  const normalizedInput = normalizeText(inputValue)
  const exactMatch = normalizedInput
    ? optionIndex.byNormalizedLabel.get(normalizedInput)
    : undefined
  const isPendingCreate = Boolean(normalizedInput) && value.id === null && !exactMatch
  const activeColor =
    (isValidHexColor(selectedOption?.color) ? selectedOption.color : null) ??
    (isValidHexColor(exactMatch?.color) ? exactMatch.color : null) ??
    (value.id !== null && isValidHexColor(accentColor) ? accentColor : null)

  const filteredOptions = useMemo(() => {
    if (!normalizedInput) return options
    if (selectedOption && normalizeText(selectedOption.label) === normalizedInput) {
      return options
    }
    return options.filter(
      (option) =>
        option.label.toLocaleLowerCase().includes(normalizedInput) ||
        (option.description?.toLocaleLowerCase().includes(normalizedInput) ?? false)
    )
  }, [options, normalizedInput, selectedOption])

  const openMenu = (): void => {
    if (disabled) return
    setOpen(true)
    onOpenOptions?.()
  }

  const closeMenu = (): void => {
    setOpen(false)
    setHighlightedIndex(-1)
  }

  const toggleMenu = (): void => {
    if (disabled) return
    if (open) {
      closeMenu()
    } else {
      openMenu()
    }
  }

  const handleInputChange = (nextText: string): void => {
    const normalized = normalizeText(nextText)
    if (!normalized) {
      onValueChange({ id: null, label: null })
    } else {
      const matched = optionIndex.byNormalizedLabel.get(normalized)
      if (matched && matched.label === nextText) {
        onValueChange({ id: matched.id, label: matched.label })
      } else {
        onValueChange({ id: null, label: nextText })
      }
    }

    if (!open) {
      openMenu()
    }
    setHighlightedIndex(-1)
  }

  const handleSelectOption = (option: RelationComboboxOption): void => {
    onValueChange({ id: option.id, label: option.label })
    closeMenu()
  }

  const handleConfirmNew = (): void => {
    const trimmed = inputValue.trim()
    if (!trimmed) {
      onValueChange({ id: null, label: null })
    } else if (exactMatch) {
      onValueChange({ id: exactMatch.id, label: exactMatch.label })
    } else {
      onValueChange({ id: null, label: trimmed })
    }
    closeMenu()
  }

  const handleClear = (): void => {
    onValueChange({ id: null, label: null })
    closeMenu()
  }

  const handleBlur = (): void => {
    const trimmed = inputValue.trim()
    if (!trimmed) {
      if (value.id !== null || value.label !== null) {
        onValueChange({ id: null, label: null })
      }
    } else if (value.id === null) {
      const matched = optionIndex.byNormalizedLabel.get(normalizeText(trimmed))
      if (matched) {
        onValueChange({ id: matched.id, label: matched.label })
      } else if (trimmed !== value.label) {
        onValueChange({ id: null, label: trimmed })
      }
    }
    closeMenu()
    onBlur?.()
  }

  const totalNavigableCount = filteredOptions.length + (isPendingCreate ? 1 : 0)

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape') {
      if (open) {
        event.preventDefault()
        closeMenu()
      }
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) {
        openMenu()
        setHighlightedIndex(totalNavigableCount > 0 ? 0 : -1)
        return
      }
      if (totalNavigableCount === 0) return
      setHighlightedIndex((prev) => (prev + 1) % totalNavigableCount)
      return
    }

    if (event.key === 'ArrowUp' && open) {
      event.preventDefault()
      if (totalNavigableCount === 0) return
      setHighlightedIndex((prev) => (prev <= 0 ? totalNavigableCount - 1 : prev - 1))
      return
    }

    if (event.key === 'Enter' && open) {
      if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        const target = filteredOptions[highlightedIndex]
        if (target) {
          event.preventDefault()
          handleSelectOption(target)
        }
        return
      }
      if (isPendingCreate && highlightedIndex === filteredOptions.length) {
        event.preventDefault()
        handleConfirmNew()
      }
    }
  }

  const contextValue: RelationComboboxContextValue = {
    state: {
      open,
      inputValue,
      highlightedIndex,
      value,
      options,
      filteredOptions,
      exactMatch,
      activeColor,
      isPendingCreate,
      isLoading,
      isError,
      invalid,
      disabled,
      maxLength
    },
    actions: {
      openMenu,
      closeMenu,
      toggleMenu,
      handleInputChange,
      handleSelectOption,
      handleConfirmNew,
      handleClear,
      handleBlur,
      handleKeyDown,
      setHighlightedIndex
    },
    meta: {
      inputId,
      listboxId,
      name,
      ariaLabel,
      placeholder
    }
  }

  return (
    <RelationComboboxContext value={contextValue}>
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          if (nextOpen) {
            openMenu()
          } else {
            closeMenu()
          }
        }}
      >
        <div data-combobox-root={inputId} className={cn('w-full', className)}>
          {children}
        </div>
      </Popover>
    </RelationComboboxContext>
  )
}

function RelationComboboxControl(): JSX.Element {
  const { state, actions, meta } = useRelationComboboxContext()
  const inputRef = useRef<HTMLInputElement | null>(null)

  const activeColor = state.activeColor

  return (
    <PopoverAnchor asChild>
      <InputGroup
        style={
          activeColor && !state.invalid
            ? {
                backgroundColor: hexToRgba(activeColor, 0.1),
                borderColor: hexToRgba(activeColor, 0.45)
              }
            : undefined
        }
      >
        {activeColor ? (
          <InputGroupAddon align="inline-start">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: activeColor }}
              aria-hidden="true"
            />
          </InputGroupAddon>
        ) : null}
        <InputGroupInput
          ref={inputRef}
          id={meta.inputId}
          name={meta.name}
          aria-label={meta.ariaLabel}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={state.open}
          aria-controls={meta.listboxId}
          aria-invalid={state.invalid}
          autoComplete="off"
          disabled={state.disabled}
          maxLength={state.maxLength}
          value={state.inputValue}
          placeholder={meta.placeholder}
          onFocus={actions.openMenu}
          onChange={(event) => actions.handleInputChange(event.target.value)}
          onKeyDown={actions.handleKeyDown}
          onBlur={actions.handleBlur}
        />
        <InputGroupAddon align="inline-end">
          {state.isPendingCreate ? (
            <Badge
              variant="secondary"
              className="h-4.5 px-1.5 text-[10px] font-medium"
              title="Sẽ tự động tạo danh mục mới khi lưu văn bản"
            >
              Mới
            </Badge>
          ) : null}
          <InputGroupButton
            size="icon-xs"
            tabIndex={-1}
            disabled={state.disabled}
            aria-label={meta.ariaLabel ? `Mở danh sách ${meta.ariaLabel}` : 'Mở danh sách chọn'}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              if (!state.open) {
                inputRef.current?.focus()
              }
              actions.toggleMenu()
            }}
          >
            {state.isLoading ? <Loader2 className="animate-spin" /> : <ChevronDown />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </PopoverAnchor>
  )
}

function RelationComboboxContent({ className }: { className?: string }): JSX.Element {
  const { state, actions, meta } = useRelationComboboxContext()
  const hasSelection = state.value.id !== null || Boolean(state.inputValue.trim())

  return (
    <PopoverContent
      id={meta.listboxId}
      role="listbox"
      align="start"
      onOpenAutoFocus={(event) => event.preventDefault()}
      onCloseAutoFocus={(event) => event.preventDefault()}
      onInteractOutside={(event) => {
        const target = event.target
        if (
          target instanceof Element &&
          target.closest(`[data-combobox-root="${CSS.escape(meta.inputId)}"]`)
        ) {
          event.preventDefault()
        }
      }}
      onMouseDown={(event) => event.preventDefault()}
      onWheel={(event) => event.stopPropagation()}
      className={cn(
        'max-h-60 w-auto min-w-(--radix-popover-trigger-width) max-w-80 overflow-y-auto',
        className
      )}
    >
      <div className="flex flex-col gap-0.5">
        {hasSelection ? (
          <>
            <button
              type="button"
              role="option"
              aria-selected={false}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              onClick={actions.handleClear}
            >
              <X className="size-3.5 shrink-0" />
              <span>Không chọn</span>
            </button>
            <Separator className="my-0.5" />
          </>
        ) : null}

        {state.isLoading ? (
          <div className="px-2 py-2 text-xs text-muted-foreground">Đang tải danh mục…</div>
        ) : state.isError ? (
          <div className="px-2 py-2 text-xs text-destructive">
            Không thể tải danh mục. Bạn vẫn có thể nhập mới để tự tạo khi lưu.
          </div>
        ) : state.filteredOptions.length === 0 && !state.isPendingCreate ? (
          <div className="px-2 py-2 text-xs text-muted-foreground">
            Chưa có dữ liệu. Nhập tên để tự tạo khi lưu.
          </div>
        ) : (
          state.filteredOptions.map((option, index) => {
            const isSelected = state.value.id === option.id
            const isHighlighted = index === state.highlightedIndex
            return (
              <button
                key={option.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground',
                  isHighlighted ? 'bg-accent text-accent-foreground' : ''
                )}
                onMouseEnter={() => actions.setHighlightedIndex(index)}
                onClick={() => actions.handleSelectOption(option)}
              >
                <div className="flex min-w-0 items-center gap-2">
                  {option.color ? (
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: option.color }}
                      aria-hidden="true"
                    />
                  ) : null}
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{option.label}</span>
                    {option.description ? (
                      <span className="truncate text-[11px] text-muted-foreground">
                        {option.description}
                      </span>
                    ) : null}
                  </div>
                </div>
                {isSelected ? <Check className="size-3.5 shrink-0 text-primary" /> : null}
              </button>
            )
          })
        )}

        {state.isPendingCreate ? (
          <>
            {state.filteredOptions.length > 0 ? <Separator className="my-0.5" /> : null}
            <button
              type="button"
              role="option"
              aria-selected={state.highlightedIndex === state.filteredOptions.length}
              className={cn(
                'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs text-primary hover:bg-accent',
                state.highlightedIndex === state.filteredOptions.length ? 'bg-accent' : ''
              )}
              onMouseEnter={() => actions.setHighlightedIndex(state.filteredOptions.length)}
              onClick={actions.handleConfirmNew}
            >
              <Plus className="size-3.5 shrink-0" />
              <span className="truncate">
                Tạo mới &ldquo;{state.inputValue.trim()}&rdquo; khi lưu
              </span>
            </button>
          </>
        ) : null}
      </div>
    </PopoverContent>
  )
}

export type RelationComboboxProps = Omit<RelationComboboxRootProps, 'children'>

export function RelationCombobox(props: RelationComboboxProps): JSX.Element {
  return (
    <RelationComboboxRoot {...props}>
      <RelationComboboxControl />
      <RelationComboboxContent />
    </RelationComboboxRoot>
  )
}

RelationCombobox.Root = RelationComboboxRoot
RelationCombobox.Control = RelationComboboxControl
RelationCombobox.Content = RelationComboboxContent
