import { TrendTable } from "@/components/trend-table"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { starsAndForks, type Range, type Repo } from "@/lib/stats"

export function StarsAndForks({ repos, range }: { repos: Repo[]; range: Range }) {
  const rows = starsAndForks(repos, range)
  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>
          <h2>Stars and forks</h2>
        </CardTitle>
        <CardDescription>Stars are like bookmarks. Forks are copies people make on GitHub to change the code.</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length > 0 ? (
          <TrendTable nameLabel="Repo" valueLabel="Total" tooltipLabel="Total" rows={rows} range={range} />
        ) : (
          <p className="text-sm">No stars or forks as of the end of this period.</p>
        )}
      </CardContent>
    </Card>
  )
}
