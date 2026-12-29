import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { addDays, formatRange } from "@/lib/stats"

type Entry = { name: string; total: number; unique: number }

export function BarList({
  title,
  description,
  day,
  entries,
}: {
  title: string
  description: string
  day: string | null
  entries: Entry[]
}) {
  const max = Math.max(...entries.map((e) => e.total), 1)
  return (
    <Card className="min-w-0 gap-4">
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-xs text-muted-foreground">
          {day
            ? `GitHub's 14-day total, about ${formatRange({ from: addDays(day, -14), to: addDays(day, -1) })}`
            : "No snapshot was saved in this period"}
        </p>
        {day && entries.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">None recorded</p>}
        {entries.length > 0 && (
          <table className="w-full table-fixed text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="pb-2 text-left font-normal">{title === "Referrers" ? "Site" : "Page"}</th>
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
      </CardContent>
    </Card>
  )
}
