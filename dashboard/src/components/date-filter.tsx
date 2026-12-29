import { useState } from "react"
import { CalendarIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatRange, type Range } from "@/lib/stats"

export const PRESETS = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "all", label: "All time" },
]

// The calendar works in local dates, the data in plain YYYY-MM-DD strings
const toLocal = (date: string) => new Date(`${date}T00:00:00`)
const fromLocal = (d: Date) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-")

export function DateFilter({
  preset,
  range,
  bounds,
  onPreset,
  onCustom,
}: {
  preset: string
  range: Range
  bounds: Range
  onPreset: (preset: string) => void
  onCustom: (range: Range) => void
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<DateRange>()

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ToggleGroup
        type="single"
        variant="outline"
        aria-label="Date range"
        className="bg-card"
        value={preset}
        onValueChange={(value) => value && onPreset(value)}
      >
        {PRESETS.map((p) => (
          <ToggleGroupItem
            key={p.value}
            value={p.value}
            className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
          >
            {p.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (next) setDraft({ from: toLocal(range.from), to: toLocal(range.to) })
        }}
      >
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="border-input bg-card font-normal dark:bg-card"
            aria-label={`Custom date range, showing ${formatRange(range)}`}
          >
            <CalendarIcon aria-hidden />
            {formatRange(range)}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0" aria-label="Pick a custom date range">
          <Calendar
            mode="range"
            autoFocus
            defaultMonth={toLocal(range.to)}
            startMonth={toLocal(bounds.from)}
            endMonth={toLocal(bounds.to)}
            disabled={{ before: toLocal(bounds.from), after: toLocal(bounds.to) }}
            resetOnSelect
            selected={draft}
            onSelect={setDraft}
          />
          <div className="flex items-center justify-between gap-2 border-t p-3">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {draft?.from
                ? draft.to
                  ? formatRange({ from: fromLocal(draft.from), to: fromLocal(draft.to) })
                  : "Pick an end date"
                : "Pick a start date"}
            </p>
            <Button
              size="sm"
              disabled={!draft?.from || !draft.to}
              onClick={() => {
                if (!draft?.from || !draft.to) return
                onCustom({ from: fromLocal(draft.from), to: fromLocal(draft.to) })
                setOpen(false)
              }}
            >
              Apply
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
