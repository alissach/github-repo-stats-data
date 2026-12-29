import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react"
import { Card } from "@/components/ui/card"
import { dayCount, type Range } from "@/lib/stats"

export function StatCard({
  label,
  value,
  previous,
  previousRange,
}: {
  label: string
  value: number
  previous: number
  previousRange: Range | null
}) {
  const change = value - previous
  const Icon = change > 0 ? ArrowUpRight : change < 0 ? ArrowDownRight : ArrowRight
  return (
    <Card className="gap-1 px-5 py-4">
      <h2 className="text-sm text-muted-foreground">{label}</h2>
      <p className="text-3xl font-semibold">{value.toLocaleString("en-US")}</p>
      {previousRange ? (
        <p className="flex items-start gap-1 text-xs text-muted-foreground">
          <Icon aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>
            <span className="font-medium text-foreground">
              {change === 0 ? "No change" : `${change > 0 ? "+" : "−"}${Math.abs(change).toLocaleString("en-US")}`}
            </span>{" "}
            from {previous.toLocaleString("en-US")} in the previous {dayCount(previousRange)} days
          </span>
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">Not enough history to compare</p>
      )}
    </Card>
  )
}
