import { useState } from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, type BarShapeProps } from "recharts"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { bucketUnit, buckets, formatRange, repoColor, sum, type Bucket, type Metric, type Range, type Repo } from "@/lib/stats"

type Option = { metric: Metric; label: string; description: string }
type Row = Bucket & Record<`r${number}`, number>

/** Four even, whole-number steps that reach the tallest bar. */
function axisTicks(max: number) {
  const raw = Math.max(max / 4, 1)
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = Math.ceil([1, 2, 2.5, 5, 10].find((n) => n * power >= raw)! * power)
  return [0, 1, 2, 3, 4].map((n) => n * step)
}

const tick = { fill: "var(--muted-foreground)" }

export function TrafficChart({
  title,
  options,
  allRepos,
  repos,
  range,
}: {
  title: string
  options: Option[]
  allRepos: Repo[]
  repos: Repo[]
  range: Range
}) {
  const [metric, setMetric] = useState<Metric>(options[0].metric)
  const option = options.find((o) => o.metric === metric)!
  const series = repos.map((repo) => ({
    repo,
    key: `r${allRepos.indexOf(repo)}` as const,
    color: repoColor(allRepos, repo),
  }))
  const config: ChartConfig = Object.fromEntries(
    series.map((s) => [s.key, { label: s.repo.name, color: s.color }])
  )
  const rows = buckets(range).map(
    (bucket) =>
      ({
        ...bucket,
        ...Object.fromEntries(series.map((s) => [s.key, sum([s.repo], metric, bucket)])),
      }) as Row
  )
  const total = sum(repos, metric, range)
  const ticks = axisTicks(Math.max(...rows.map((row) => series.reduce((n, s) => n + row[s.key], 0))))

  // Rounds only the top of each stack and leaves a 2px gap between segments
  const segment = (index: number) => (props: BarShapeProps) => {
    const { x, y, width, height, payload } = props as BarShapeProps & { payload: Row }
    if (!height || height <= 0) return <g />
    const isTop = series.slice(index + 1).every((s) => !payload[s.key])
    const top = isTop ? y : y + 2
    const h = Math.max(isTop ? height : height - 2, 1)
    const r = isTop ? Math.min(4, h, width / 2) : 0
    return (
      <path
        fill={series[index].color}
        d={`M${x},${top + h}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${top + h}Z`}
      />
    )
  }

  return (
    <Card className="min-w-0 gap-4">
      <CardHeader className="max-sm:flex max-sm:flex-col">
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription>{option.description}</CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            aria-label={`${title} count`}
            value={metric}
            onValueChange={(value) => value && setMetric(value as Metric)}
          >
            {options.map((o) => (
              <ToggleGroupItem
                key={o.metric}
                value={o.metric}
                className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                {o.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-end gap-3">
        <p className="text-xs text-muted-foreground">Per {bucketUnit(range)}</p>
        <div className="relative">
          <ChartContainer
            config={config}
            className="aspect-auto h-60 w-full rounded-md has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
            role="group"
            aria-label={`${title}, ${option.label.toLowerCase()}, per ${bucketUnit(range)}, ${formatRange(range)}. Total ${total}. The data table below has every value.`}
          >
            <BarChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--grid)" />
              <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: "var(--axis)" }} tickMargin={8} minTickGap={24} />
              <YAxis ticks={ticks} domain={[0, ticks[4]]} interval={0} tick={tick} tickLine={false} axisLine={false} width="auto" />
              <ChartTooltip
                cursor={{ stroke: "none" }}
                content={
                  <ChartTooltipContent
                    className="min-w-60"
                    labelFormatter={(_, payload) => formatRange(payload[0].payload as Row)}
                  />
                }
              />
              {series.map((s, i) => (
                <Bar key={s.key} dataKey={s.key} stackId="repos" fill={s.color} maxBarSize={24} shape={segment(i)} isAnimationActive={false} />
              ))}
            </BarChart>
          </ChartContainer>
          {total === 0 && (
            <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">
              Nothing recorded in this period
            </p>
          )}
        </div>
        {series.length > 1 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {series.map((s) => (
              <li key={s.key} className="flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-[2px]" style={{ background: s.color }} />
                {s.repo.name}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
