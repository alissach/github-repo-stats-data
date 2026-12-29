import { ArrowDownRight, ArrowRight, ArrowUpRight, Info } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { dayCount, type Range } from "@/lib/stats"

export function StatCard({
  label,
  value,
  detail,
  previous,
  previousRange,
  compare,
  info,
}: {
  label: string
  value: number
  detail?: string
  previous: number
  previousRange: Range | null
  compare: boolean
  info?: { title: string; body: string[] }
}) {
  const change = value - previous
  const days = previousRange ? dayCount(previousRange) : 0
  const Icon = change > 0 ? ArrowUpRight : change < 0 ? ArrowDownRight : ArrowRight
  return (
    <Card className="gap-1 px-5 py-4">
      <div className="flex items-start justify-between gap-1">
        <h2 className="text-sm text-muted-foreground">{label}</h2>
        {info && (
          <Popover>
            <PopoverTrigger
              aria-label={info.title}
              className="-mt-0.5 -mr-1.5 grid size-6 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Info aria-hidden className="size-4" />
            </PopoverTrigger>
            <PopoverContent
              aria-label={info.title}
              collisionPadding={16}
              className="grid w-80 max-w-[calc(100vw-2rem)] gap-2 text-sm"
            >
              <p className="font-medium">{info.title}</p>
              {info.body.map((text) => (
                <p key={text} className="text-muted-foreground">{text}</p>
              ))}
            </PopoverContent>
          </Popover>
        )}
      </div>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-3xl font-semibold">{value.toLocaleString("en-US")}</span>
        {detail && <span className="text-sm text-muted-foreground">{detail}</span>}
      </p>
      {!compare ? null : previousRange ? (
        <p className="flex items-start gap-1 text-xs text-muted-foreground">
          <Icon aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>
            <span className="font-medium text-foreground">
              {change === 0 ? "No change" : `${change > 0 ? "+" : "−"}${Math.abs(change).toLocaleString("en-US")}`}
            </span>{" "}
            from {previous.toLocaleString("en-US")} in the previous {days === 1 ? "day" : `${days} days`}
          </span>
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">Not enough history to compare</p>
      )}
    </Card>
  )
}
