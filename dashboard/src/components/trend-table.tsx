import { Area, AreaChart, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { formatRange, longDate, type Range, type TrendRow } from "@/lib/stats"

/** One small line per row on a shared scale. The last column has the number as text. */
export function TrendTable({
  nameLabel,
  valueLabel,
  tooltipLabel,
  rows,
  range,
}: {
  nameLabel: string
  valueLabel: string
  tooltipLabel: string
  rows: TrendRow[]
  range: Range
}) {
  const max = Math.max(...rows.flatMap((row) => row.points.map((p) => p.value ?? 0)), 1)
  return (
    <table className="w-full table-fixed text-sm">
      <thead className="text-xs text-muted-foreground">
        <tr>
          <th scope="col" className="w-2/5 pb-2 text-left font-normal">{nameLabel}</th>
          <th scope="col" className="pb-2 text-left font-normal">{formatRange(range)}</th>
          <th scope="col" className="w-14 pb-2 text-right font-normal">{valueLabel}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.name} className="border-t">
            <th scope="row" className="py-2 pr-3 text-left font-normal break-words">{row.name}</th>
            <td>
              <ChartContainer aria-hidden config={{ value: { label: tooltipLabel, color: "var(--series-1)" } }} className="aspect-auto h-9 w-full">
                <AreaChart accessibilityLayer={false} data={row.points} margin={{ top: 3, right: 2, bottom: 1, left: 2 }}>
                  <XAxis hide dataKey="day" />
                  <YAxis hide domain={[0, max]} />
                  <ChartTooltip
                    allowEscapeViewBox={{ x: false, y: true }}
                    wrapperStyle={{ zIndex: 10 }}
                    content={<ChartTooltipContent className="min-w-48" labelFormatter={(_, payload) => longDate(payload[0].payload.day)} />}
                  />
                  <Area
                    dataKey="value"
                    type="stepAfter"
                    connectNulls
                    stroke="var(--series-1)"
                    strokeWidth={2}
                    fill="var(--series-1)"
                    fillOpacity={0.12}
                    dot={row.points.filter((p) => p.value !== null).length === 1}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ChartContainer>
            </td>
            <td className="text-right font-medium tabular-nums">{row.summary}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
