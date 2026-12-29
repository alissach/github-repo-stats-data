export type Metric = "views" | "visitors" | "others" | "clones" | "cloners"
type DailyRow = [date: string, views: number, visitors: number, clones: number, cloners: number]
type SnapshotRow = [name: string, total: number, unique: number]
type RunningTotal = [date: string, total: number][]
type SnapshotKind = "paths" | "referrers"

export type Repo = {
  name: string
  owner: string
  daily: DailyRow[]
  paths: Record<string, SnapshotRow[]>
  referrers: Record<string, SnapshotRow[]>
  stars: RunningTotal
  forks: RunningTotal
}

export type TrendRow = {
  name: string
  points: { day: string; value: number | null }[]
  summary: number
}

/** Inclusive on both ends. Dates are YYYY-MM-DD strings in UTC, like GitHub's. */
export type Range = { from: string; to: string }
export type Bucket = Range & { label: string }

export const METRICS: Metric[] = ["views", "visitors", "others", "clones", "cloners"]

/**
 * GitHub never says who visited, so "others" is an estimate: each repo's unique
 * visitors that day, minus one for the owner.
 */
const VALUE: Record<Metric, (row: DailyRow) => number> = {
  views: (row) => row[1],
  visitors: (row) => row[2],
  others: (row) => Math.max(row[2] - 1, 0),
  clones: (row) => row[3],
  cloners: (row) => row[4],
}

const DAY_MS = 86_400_000
const MAIN_PAGE = "Main page"

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10)

export const dayCount = ({ from, to }: Range) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", ...options })

export const shortDate = (date: string) => format(date, { month: "short", day: "numeric" })
export const longDate = (date: string) =>
  format(date, { month: "short", day: "numeric", year: "numeric" })

export function formatRange({ from, to }: Range) {
  if (from === to) return longDate(to)
  return `${from.slice(0, 4) === to.slice(0, 4) ? shortDate(from) : longDate(from)} – ${longDate(to)}`
}

export function dataBounds(repos: Repo[]): Range {
  const dates = repos.flatMap((r) => r.daily.map((row) => row[0])).sort()
  return { from: dates[0], to: dates[dates.length - 1] }
}

export const sum = (repos: Repo[], metric: Metric, { from, to }: Range) =>
  repos.reduce(
    (total, repo) =>
      repo.daily.reduce(
        (n, row) => (row[0] >= from && row[0] <= to ? n + VALUE[metric](row) : n),
        total
      ),
    0
  )

/** Same-length period right before `range`, or null if the data doesn't cover it. */
export function previousRange(range: Range, bounds: Range): Range | null {
  const previous = { from: addDays(range.from, -dayCount(range)), to: addDays(range.from, -1) }
  return previous.from >= bounds.from ? previous : null
}

export const bucketUnit = (range: Range) => {
  const days = dayCount(range)
  return days <= 31 ? "day" : days <= 190 ? "week" : "month"
}

/** Days, 7-day blocks or calendar months, so bars stay readable at any range. */
export function buckets(range: Range): Bucket[] {
  const unit = bucketUnit(range)
  const result: Bucket[] = []
  // Walk backwards so the most recent 7-day block is always a full one
  let to = range.to
  while (to >= range.from) {
    let from = to
    if (unit === "week") from = addDays(to, -6)
    if (unit === "month") from = `${to.slice(0, 7)}-01`
    if (from < range.from) from = range.from
    result.unshift({
      from,
      to,
      label: unit === "month" ? format(from, { month: "short", year: "2-digit" }) : shortDate(from),
    })
    to = addDays(from, -1)
  }
  return result
}

/** Days in range when the stats job saved something. It runs the day after the data. */
const snapshotDays = (allRepos: Repo[], { from, to }: Range) => {
  const last = addDays(to, 1)
  const days = allRepos.flatMap((r) => [...Object.keys(r.paths), ...Object.keys(r.referrers)])
  return [...new Set(days)].filter((day) => day >= from && day <= last).sort()
}

/** Shortens /owner/repo/tree/main to /tree/main, or repo/tree/main when several repos are shown. */
function entryLabel(name: string, kind: SnapshotKind, repo: Repo, showRepo: boolean) {
  if (kind === "referrers") return name
  const root = `/${repo.owner}/${repo.name}`
  const full = name.startsWith(root) ? name.slice(root.length) || MAIN_PAGE : name
  // Commit IDs are 40 characters. GitHub shows the first 7
  const path = full.replace(/\b([0-9a-f]{7})[0-9a-f]{33}\b/g, "$1")
  if (!showRepo) return path
  return `${repo.name}${path === MAIN_PAGE ? "" : path}`
}

/**
 * Top entries from the newest snapshot in range. Each snapshot already covers
 * the 14 days before it, so summing several would count visits repeatedly.
 * A repo with no file on that day had nothing to report.
 */
export function topEntries(allRepos: Repo[], repos: Repo[], kind: SnapshotKind, range: Range) {
  const day = snapshotDays(allRepos, range).pop()
  if (!day) return { day: null, entries: [] }

  const totals = new Map<string, { total: number; unique: number }>()
  for (const repo of repos) {
    for (const [name, total, unique] of repo[kind][day] ?? []) {
      const label = entryLabel(name, kind, repo, repos.length > 1)
      const entry = totals.get(label) ?? { total: 0, unique: 0 }
      totals.set(label, { total: entry.total + total, unique: entry.unique + unique })
    }
  }
  const entries = [...totals]
    .map(([name, counts]) => ({ name, ...counts }))
    .sort((a, b) => b.total - a.total || b.unique - a.unique || a.name.localeCompare(b.name))
    .slice(0, 10)
  return { day, entries }
}

/** A repo keeps its color no matter which filter is on. */
export const repoColor = (allRepos: Repo[], repo: Repo) => {
  const index = allRepos.indexOf(repo)
  return index < 8 ? `var(--series-${index + 1})` : "var(--muted-foreground)"
}

/** Unique cloners on days the same repo was also viewed. The rest look automated. */
export const clonersOnViewedDays = (repos: Repo[], { from, to }: Range) =>
  repos
    .flatMap((repo) => repo.daily)
    .filter((row) => row[0] >= from && row[0] <= to && VALUE.views(row) > 0)
    .reduce((n, row) => n + VALUE.cloners(row), 0)

/** Every site in the range's snapshots, ordered by its highest 14-day view total. */
export function referrerNames(repos: Repo[], range: Range) {
  const last = addDays(range.to, 1)
  const highest = new Map<string, number>()
  for (const repo of repos)
    for (const [day, rows] of Object.entries(repo.referrers))
      if (day >= range.from && day <= last)
        for (const [name, total] of rows) highest.set(name, Math.max(highest.get(name) ?? 0, total))
  return [...highest].sort((a, b) => b[1] - a[1]).map(([name]) => name)
}

const eachDay = ({ from, to }: Range) =>
  Array.from({ length: dayCount({ from, to }) }, (_, i) => addDays(from, i))

/**
 * Visitors per site or page in each day's 14-day snapshot. A day without a run
 * has no value. A day with a run that didn't list the entry counts as 0.
 */
export function entryTrends(allRepos: Repo[], repos: Repo[], kind: SnapshotKind, range: Range): TrendRow[] {
  const runs = new Set(snapshotDays(allRepos, range))
  const byName = new Map<string, Map<string, number>>()
  for (const repo of repos)
    for (const day of runs)
      for (const [name, , unique] of repo[kind][day] ?? []) {
        const label = entryLabel(name, kind, repo, repos.length > 1)
        const values = byName.get(label) ?? new Map<string, number>()
        byName.set(label, values.set(day, (values.get(day) ?? 0) + unique))
      }
  const days = eachDay({ from: range.from, to: addDays(range.to, 1) })
  const total = (row: TrendRow) => row.points.reduce((n, p) => n + (p.value ?? 0), 0)
  return [...byName]
    .map(([name, values]) => ({
      name,
      points: days.map((day) => ({ day, value: runs.has(day) ? (values.get(day) ?? 0) : null })),
      summary: Math.max(...values.values()),
    }))
    .sort((a, b) => b.summary - a.summary || total(b) - total(a) || a.name.localeCompare(b.name))
    .slice(0, 15)
}

/** Running totals, leaving out anything still at 0 when the range ends. */
export const starsAndForks = (repos: Repo[], range: Range): TrendRow[] =>
  repos.flatMap((repo) =>
    (["stars", "forks"] as const).flatMap((kind) => {
      const totalOn = (day: string) => repo[kind].findLast(([date]) => date <= day)?.[1] ?? 0
      const summary = totalOn(range.to)
      if (summary === 0) return []
      const points = eachDay(range).map((day) => ({ day, value: totalOn(day) }))
      return [{ name: `${repo.name} ${kind}`, points, summary }]
    })
  )

export function busiestRepo(repos: Repo[]) {
  const bounds = dataBounds(repos)
  return repos.reduce((best, repo) => (sum([repo], "views", bounds) > sum([best], "views", bounds) ? repo : best))
}
