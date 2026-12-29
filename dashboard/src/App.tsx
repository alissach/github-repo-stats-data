import { useEffect, useState } from "react"
import { Moon, Sun } from "lucide-react"
import { BarList } from "@/components/bar-list"
import { DataTable } from "@/components/data-table"
import { DateFilter, PRESETS } from "@/components/date-filter"
import { StatCard } from "@/components/stat-card"
import { TrafficChart } from "@/components/traffic-chart"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { addDays, dataBounds, longDate, previousRange, sum, topEntries, type Metric, type Range, type Repo } from "@/lib/stats"
import { applyTheme, initialTheme } from "@/lib/theme"

const STAT_LABELS: [Metric, string][] = [
  ["views", "Views"],
  ["visitors", "Unique visitors"],
  ["clones", "Clones"],
  ["cloners", "Unique cloners"],
]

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
    repo: params.get("repo") ?? "all",
    preset: custom ? "" : PRESETS.some((p) => p.value === preset) ? preset : "30",
    custom,
  }
}

function writeFilters({ repo, preset, custom }: Filters) {
  const params = new URLSearchParams()
  if (repo !== "all") params.set("repo", repo)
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
        localStorage.setItem("theme", next)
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
    const next = { ...filters, ...changes }
    setFilters(next)
    writeFilters(next)
  }

  const bounds = dataBounds(allRepos)
  const range = resolveRange(filters, bounds)
  const selected = allRepos.find((r) => r.name === filters.repo)
  const repos = selected ? [selected] : allRepos
  const previous = previousRange(range, bounds)
  const referrers = topEntries(allRepos, repos, "referrers", range)
  const paths = topEntries(allRepos, repos, "paths", range)

  return (
    <>
      <section aria-label="Filters" className="flex flex-wrap items-center gap-2">
        <DateFilter
          preset={filters.preset}
          range={range}
          bounds={bounds}
          onPreset={(preset) => update({ preset, custom: null })}
          onCustom={(custom) => update({ preset: "", custom })}
        />
        <Select value={selected?.name ?? "all"} onValueChange={(repo) => update({ repo })}>
          <SelectTrigger aria-label="Repo" className="bg-card dark:bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All repos</SelectItem>
            {allRepos.map((repo) => (
              <SelectItem key={repo.name} value={repo.name}>{repo.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      <section aria-label="Totals" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STAT_LABELS.map(([metric, label]) => (
          <StatCard
            key={metric}
            label={label}
            value={sum(repos, metric, range)}
            previous={previous ? sum(repos, metric, previous) : 0}
            previousRange={previous}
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
            { metric: "views", label: "Total", description: "Every page load on GitHub, including repeat visits and refreshes." },
            { metric: "visitors", label: "Unique", description: "Different people per day, added up. Someone who visits on two days counts twice." },
          ]}
        />
        <TrafficChart
          title="Clones"
          allRepos={allRepos}
          repos={repos}
          range={range}
          options={[
            { metric: "clones", label: "Total", description: "Full copies downloaded with Git. Bots clone too, and Download ZIP isn't counted." },
            { metric: "cloners", label: "Unique", description: "Different people or machines per day, added up. Cloning on two days counts twice." },
          ]}
        />
        <BarList title="Referrers" description="Sites that sent visitors here. Typed and bookmarked links aren't listed." {...referrers} />
        <BarList title="Top pages" description="The pages people opened most inside the repo." {...paths} />
      </div>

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
