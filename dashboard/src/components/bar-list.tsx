import { useState } from "react"
import { TrendTable } from "@/components/trend-table"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { addDays, formatRange, type Range, type TrendRow } from "@/lib/stats"

const VIEWS = ["Latest", "Over time"] as const
type View = (typeof VIEWS)[number]

type Entry = { name: string; total: number; unique: number }

export function BarList({
  title,
  description,
  day,
  entries,
  trends,
  range,
  defaultView = "Latest",
  note,
}: {
  title: string
  description: string
  day: string | null
  entries: Entry[]
  trends: TrendRow[]
  range: Range
  defaultView?: View
  note?: string
}) {
  const [view, setView] = useState<View>(defaultView)
  const nameLabel = title === "Referrers" ? "Site" : "Page"
  const max = Math.max(...entries.map((e) => e.total), 1)
  return (
    <Card className="min-w-0 gap-4">
      <CardHeader className="max-xl:flex max-xl:flex-col">
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction>
          <ToggleGroup type="single" variant="outline" size="sm" aria-label={`${title} view`} value={view} onValueChange={(value) => value && setView(value as View)}>
            {VIEWS.map((v) => (
              <ToggleGroupItem key={v} value={v} className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                {v}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-xs text-muted-foreground">
          {!day
            ? "No snapshot was saved in this period"
            : view === "Over time"
              ? "Visitors in the 14 days before each date. Peak is the highest point."
              : `GitHub's 14-day total, about ${formatRange({ from: addDays(day, -14), to: addDays(day, -1) })}`}
        </p>
        {view === "Over time" && trends.length > 0 && (
          <TrendTable nameLabel={nameLabel} valueLabel="Peak" tooltipLabel="Visitors, last 14 days" rows={trends} range={range} />
        )}
        {day && (view === "Latest" ? entries : trends).length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">None recorded</p>}
        {view === "Latest" && entries.length > 0 && (
          <table className="w-full table-fixed text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="pb-2 text-left font-normal">{nameLabel}</th>
                <th scope="col" className="w-14 pb-2 text-right font-normal">Views</th>
                <th scope="col" className="w-16 pb-2 text-right font-normal">Visitors</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.name}>
                  <th scope="row" className="py-0.5 text-left font-normal">
                    <span className="relative block rounded-sm px-2 py-1.5">
                      <span
                        aria-hidden
                        className="absolute inset-y-0 left-0 rounded-sm bg-(--bar-list)"
                        style={{ width: `${(e.total / max) * 100}%` }}
                      />
                      <span className="relative block break-words">{e.name}</span>
                    </span>
                  </th>
                  <td className="text-right font-medium tabular-nums">{e.total}</td>
                  <td className="text-right text-muted-foreground tabular-nums">{e.unique}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </CardContent>
    </Card>
  )
}
