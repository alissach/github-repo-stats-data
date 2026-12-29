import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { bucketUnit, buckets, formatRange, METRICS, sum, type Range, type Repo } from "@/lib/stats"

const HEADINGS = ["Views", "Visitors", "Others (est.)", "Clones", "Cloners"]

export function DataTable({ repos, range }: { repos: Repo[]; range: Range }) {
  return (
    <details className="rounded-xl border border-card-border bg-card shadow-sm">
      <summary className="cursor-pointer rounded-xl px-6 py-4 font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        Data table, per {bucketUnit(range)}
      </summary>
      <div className="overflow-x-auto border-t px-4 [&_[data-slot=table-container]]:overflow-visible" tabIndex={0} role="region" aria-label="Data table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Period</TableHead>
              {HEADINGS.map((h) => (
                <TableHead key={h} scope="col" className="text-right">{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {buckets(range).reverse().map((bucket) => (
              <TableRow key={bucket.from}>
                <TableCell>{formatRange(bucket)}</TableCell>
                {METRICS.map((metric) => (
                  <TableCell key={metric} className="text-right tabular-nums">{sum(repos, metric, bucket)}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </details>
  )
}
