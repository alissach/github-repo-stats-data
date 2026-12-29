import { useEffect, useState } from "react"
import { Moon, Sun } from "lucide-react"
import { BarList } from "@/components/bar-list"
import { DataTable } from "@/components/data-table"
import { DateFilter, PRESETS } from "@/components/date-filter"
import { StarsAndForks } from "@/components/stars-forks"
import { StatCard } from "@/components/stat-card"
import { Summary } from "@/components/summary"
import { TrafficChart } from "@/components/traffic-chart"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { addDays, dataBounds, entryTrends, longDate, MAIN_PAGE, previousRange, sum, topEntries, type Metric, type Range, type Repo } from "@/lib/stats"
import { applyTheme, initialTheme, saveTheme } from "@/lib/theme"

// GitHub counts people per day. Added up, that is the most there could be,
// because someone who returns on another day is counted again.
const STATS: { metric: Metric; label: string; by?: { metric: Metric; one: string; many: string } }[] = [
  { metric: "views", label: "Views", by: { metric: "visitors", one: "person", many: "people" } },
  { metric: "others", label: "Other visitors (est.)" },
  { metric: "clones", label: "Clones", by: { metric: "cloners", one: "person or bot", many: "people or bots" } },
]

const upTo = (n: number, one: string, many: string) =>
  n === 0 ? undefined : n === 1 ? `by 1 ${one}` : `by up to ${n.toLocaleString("en-US")} ${many}`

const OTHERS_INFO = {
  title: "How other visitors are estimated",
  body: [
    "GitHub doesn't say who visited. For each repo and day, this takes that day's visitors and subtracts one for the repo owner, then adds up the days. For example, 9 visitors counts as 8 others, and 1 counts as 0.",
    "It runs low on days the owner didn't visit, and can run high if the owner used more than one device or bots visited. Someone who comes back another day, or visits another repo, is counted again.",
  ],
}

type Filters = { repo: string; preset: string; custom: Range | null }

const isDate = (value: string | null): value is string =>
  !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))

// Filters live in the URL, so a view can be bookmarked or shared
function readFilters(): Filters {
  const params = new URLSearchParams(location.search)
  const from = params.get("from")
  const to = params.get("to")
  const custom = isDate(from) && isDate(to) && from <= to ? { from, to } : null
  const preset = params.get("range") ?? ""
  return {
    repo: params.get("repo") ?? "",
    preset: custom ? "" : PRESETS.some((p) => p.value === preset) ? preset : "30",
    custom,
  }
}

function writeFilters({ repo, preset, custom }: Filters) {
  const params = new URLSearchParams()
  if (repo) params.set("repo", repo)
  if (custom) {
    params.set("from", custom.from)
    params.set("to", custom.to)
  } else if (preset !== "30") params.set("range", preset)
  const query = params.toString()
  history.replaceState(null, "", query ? `?${query}` : location.pathname)
}

function resolveRange({ preset, custom }: Filters, bounds: Range): Range {
  if (custom) {
    const from = custom.from < bounds.from ? bounds.from : custom.from
    const to = custom.to > bounds.to ? bounds.to : custom.to
    return from <= to ? { from, to } : bounds
  }
  if (preset === "all") return bounds
  const from = addDays(bounds.to, 1 - Number(preset))
  return { from: from < bounds.from ? bounds.from : from, to: bounds.to }
}

function ThemeToggle() {
  const [theme, setTheme] = useState(initialTheme)
  const next = theme === "dark" ? "light" : "dark"
  return (
    <Button
      variant="outline"
      size="icon"
      className="border-input bg-card dark:bg-card"
      aria-label={`Switch to ${next} mode`}
      onClick={() => {
        saveTheme(next)
        applyTheme(next)
        setTheme(next)
      }}
    >
      {theme === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </Button>
  )
}

export default function App() {
  const [allRepos, setAllRepos] = useState<Repo[]>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetch("./data.json", { cache: "no-cache" })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json() as Promise<{ repos: Repo[] }>
      })
      .then((data) => setAllRepos(data.repos))
      .catch(() => setFailed(true))
  }, [])

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Repo traffic</h1>
          <p className="text-sm text-muted-foreground">
            {allRepos ? `GitHub traffic through ${longDate(dataBounds(allRepos).to)}, updated daily` : "GitHub traffic, updated daily"}
          </p>
        </div>
        <ThemeToggle />
      </header>
      {failed && <p role="alert">The traffic data didn't load. Refresh the page to try again.</p>}
      {!allRepos && !failed && <p className="text-muted-foreground">Loading traffic data…</p>}
      {allRepos && <Dashboard allRepos={allRepos} />}
    </main>
  )
}

function Dashboard({ allRepos }: { allRepos: Repo[] }) {
  const [filters, setFilters] = useState(readFilters)
  const update = (changes: Partial<Filters>) => {
    const next = { ...filters, repo: selected?.name ?? "all", ...changes }
    setFilters(next)
    writeFilters(next)
  }

  const bounds = dataBounds(allRepos)
  const range = resolveRange(filters, bounds)
  // Opens on the first repo unless the URL names another
  const selected =
    filters.repo === "all" ? undefined : (allRepos.find((r) => r.name === filters.repo) ?? allRepos[0])
  const repos = selected ? [selected] : allRepos
  const previous = previousRange(range, bounds)
  const referrers = topEntries(allRepos, repos, "referrers", range)
  const paths = topEntries(allRepos, repos, "paths", range)
  const pathTrends = entryTrends(allRepos, repos, "paths", range)
  // With several repos, a main page is listed under the repo's name
  const onlyMainPages =
    pathTrends.length > 0 && pathTrends.every(({ name }) => name === MAIN_PAGE || repos.some((r) => r.name === name))

  return (
    <>
      <section
        aria-label="Filters"
        data-sticky
        className="sticky top-0 z-20 -mx-4 -my-3 flex flex-wrap items-center gap-2 border-b bg-background px-4 py-3 sm:-mx-6 sm:px-6"
      >
        <Select value={selected?.name ?? "all"} onValueChange={(repo) => update({ repo })}>
          <SelectTrigger aria-label="Repo" className="bg-card font-medium max-sm:min-w-0 max-sm:flex-1 dark:bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {allRepos.map((repo) => (
              <SelectItem key={repo.name} value={repo.name}>{repo.name}</SelectItem>
            ))}
            <SelectItem value="all">All repos combined</SelectItem>
          </SelectContent>
        </Select>
        <DateFilter
          preset={filters.preset}
          range={range}
          bounds={bounds}
          onPreset={(preset) => update({ preset, custom: null })}
          onCustom={(custom) => update({ preset: "", custom })}
        />
      </section>

      <Summary repos={repos} range={range} />

      <section aria-label="Totals" className="grid gap-4 sm:grid-cols-3">
        {STATS.map(({ metric, label, by }) => (
          <StatCard
            key={metric}
            label={label}
            value={sum(repos, metric, range)}
            detail={by && upTo(sum(repos, by.metric, range), by.one, by.many)}
            previous={previous ? sum(repos, metric, previous) : 0}
            previousRange={previous}
            compare={filters.preset !== "all"}
            info={metric === "others" ? OTHERS_INFO : undefined}
          />
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <TrafficChart
          title="Views"
          allRepos={allRepos}
          repos={repos}
          range={range}
          options={[
            { metric: "views", label: "Views", description: "Every page load on GitHub, including repeat visits and refreshes." },
            { metric: "visitors", label: "Visitors", description: "How many people came each day. Someone who comes back another day is counted again." },
            { metric: "others", label: "Others", description: "Estimated visitors besides the repo owner. Each repo's visitors that day, minus one." },
          ]}
        />
        <TrafficChart
          title="Clones"
          allRepos={allRepos}
          repos={repos}
          range={range}
          options={[
            { metric: "clones", label: "Clones", description: "Full copies downloaded with Git. Bots clone too, and Download ZIP isn't counted." },
            { metric: "cloners", label: "Cloners", description: "How many people or bots cloned each day. Cloning again another day is counted again." },
          ]}
        />
        <BarList title="Referrers" description="Sites that sent visitors here. Typed and bookmarked links aren't listed." {...referrers} trends={entryTrends(allRepos, repos, "referrers", range)} range={range} />
        <BarList title="Top paths" description="The pages people opened most inside the repo." {...paths} trends={pathTrends} range={range} defaultView="Over time" note={onlyMainPages ? "No other pages were recorded for these dates." : undefined} />
      </div>

      <StarsAndForks repos={repos} range={range} />

      <DataTable repos={repos} range={range} />

      <footer className="text-sm text-muted-foreground">
        <h2 className="mb-1 font-medium text-foreground">Original reports</h2>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {allRepos.map((repo) => (
            <li key={repo.name}>
              <a
                className="rounded-sm underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                href={`./${repo.owner}/${repo.name}/latest-report/report.html`}
              >
                {repo.name}
              </a>
            </li>
          ))}
        </ul>
      </footer>
    </>
  )
}
