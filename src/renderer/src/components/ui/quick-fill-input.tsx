import { useMemo, useRef, useState } from 'react'
import type { JSX } from 'react'
import { ChevronDown, Loader2 } from 'lucide-react'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from '@/components/ui/input-group'
import { cn } from '@/lib/utils'

export interface QuickFillSuggestion {
  label: string
  value: string
}

export interface QuickFillInputProps {
  id?: string
  name?: string
  'aria-label'?: string
  value: string
  onValueChange: (value: string) => void
  onBlur?: () => void
  onOpenSuggestions?: () => void
  suggestions: QuickFillSuggestion[]
  isLoading?: boolean
  isError?: boolean
  placeholder?: string
  invalid?: boolean
  className?: string
}

export function QuickFillInput({
  id,
  name,
  'aria-label': ariaLabel,
  value,
  onValueChange,
  onBlur,
  onOpenSuggestions,
  suggestions,
  isLoading = false,
  isError = false,
  placeholder = 'Nhập hoặc chọn nhanh…',
  invalid = false,
  className
}: QuickFillInputProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)

  const openSuggestions = (): void => {
    setIsOpen(true)
    onOpenSuggestions?.()
  }

  const filteredSuggestions = useMemo(() => {
    const normalized = value.trim().toLocaleLowerCase()
    if (!normalized) return suggestions
    const exactMatch = suggestions.some((item) => item.value.toLocaleLowerCase() === normalized)
    if (exactMatch) return suggestions
    return suggestions.filter(
      (item) =>
        item.label.toLocaleLowerCase().includes(normalized) ||
        item.value.toLocaleLowerCase().includes(normalized)
    )
  }, [suggestions, value])

  const handleSelect = (selectedValue: string): void => {
    onValueChange(selectedValue)
    setIsOpen(false)
    setHighlightedIndex(-1)
  }

  return (
    <div className={cn('relative w-full', className)}>
      <InputGroup>
        <InputGroupInput
          ref={inputRef}
          id={id}
          name={name}
          aria-label={ariaLabel}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={id ? `${id}-suggestions` : undefined}
          aria-invalid={invalid}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onFocus={openSuggestions}
          onChange={(event) => {
            onValueChange(event.target.value)
            if (!isOpen) {
              openSuggestions()
            }
            setHighlightedIndex(-1)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsOpen(false)
              setHighlightedIndex(-1)
              return
            }
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              if (!isOpen) {
                openSuggestions()
                setHighlightedIndex(0)
                return
              }
              setHighlightedIndex((prev) =>
                filteredSuggestions.length === 0 ? -1 : (prev + 1) % filteredSuggestions.length
              )
              return
            }
            if (event.key === 'ArrowUp' && isOpen) {
              event.preventDefault()
              setHighlightedIndex((prev) =>
                filteredSuggestions.length === 0
                  ? -1
                  : prev <= 0
                    ? filteredSuggestions.length - 1
                    : prev - 1
              )
              return
            }
            if (event.key === 'Enter' && isOpen && highlightedIndex >= 0) {
              const target = filteredSuggestions[highlightedIndex]
              if (target) {
                event.preventDefault()
                handleSelect(target.value)
              }
            }
          }}
          onBlur={() => {
            setIsOpen(false)
            setHighlightedIndex(-1)
            onBlur?.()
          }}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            tabIndex={-1}
            aria-label={ariaLabel ? `Mở gợi ý ${ariaLabel}` : 'Mở danh sách gợi ý'}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              if (isOpen) {
                setIsOpen(false)
              } else {
                inputRef.current?.focus()
                openSuggestions()
              }
            }}
          >
            {isLoading ? <Loader2 className="animate-spin" /> : <ChevronDown />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>

      {isOpen ? (
        <div
          id={id ? `${id}-suggestions` : undefined}
          role="listbox"
          className="absolute z-50 mt-1 flex max-h-56 w-full min-w-40 flex-col overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {isLoading ? (
            <div className="px-2 py-1.5 text-sm text-muted-foreground">Đang tải gợi ý…</div>
          ) : isError ? (
            <div className="px-2 py-1.5 text-sm text-destructive">
              Không thể tải danh mục gợi ý. Bạn vẫn có thể nhập tự do.
            </div>
          ) : filteredSuggestions.length === 0 ? (
            <div className="px-2 py-1.5 text-sm text-muted-foreground">
              Không có gợi ý trùng khớp — giữ nguyên nội dung đang gõ.
            </div>
          ) : (
            filteredSuggestions.map((item, index) => (
              <button
                key={`${item.value}-${index}`}
                type="button"
                role="option"
                aria-selected={item.value === value}
                className={cn(
                  'w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground',
                  index === highlightedIndex ? 'bg-accent text-accent-foreground' : ''
                )}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleSelect(item.value)}
              >
                {item.label}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  )
}
