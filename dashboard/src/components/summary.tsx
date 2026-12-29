import { Card } from "@/components/ui/card"
import { clonersOnViewedDays, formatRange, referrerNames, sum, type Range, type Repo } from "@/lib/stats"

const list = new Intl.ListFormat("en-US", { type: "conjunction" })
const count = (n: number, noun: string) => `${n.toLocaleString("en-US")} ${noun}${n === 1 ? "" : "s"}`

/** Fixed rules, so every sentence follows directly from the filtered numbers. */
function cloneAnswer(repos: Repo[], range: Range) {
  const cloners = sum(repos, "cloners", range)
  const limits = "GitHub doesn't track who uses the code, and Download ZIP isn't counted."
  if (cloners === 0) return { headline: "No clones recorded", detail: limits }

  const maybePeople = clonersOnViewedDays(repos, range)
  const automated = cloners - maybePeople
  const headline =
    maybePeople === 0
      ? "Probably no real people cloned"
      : maybePeople === 1
        ? "1 cloner may be a real person"
        : `${count(maybePeople, "cloner")} may be real people`
  const reason =
    automated === 0
      ? `${cloners === 1 ? "It" : `All ${cloners.toLocaleString("en-US")}`} came on a day when someone also viewed that repo.`
      : `${automated === cloners ? `${cloners === 1 ? "The only cloner" : `All ${count(cloners, "cloner")}`}` : automated === 1 ? "The other one" : `The other ${automated.toLocaleString("en-US")}`} came on ${automated === 1 ? "a day" : "days"} when nobody viewed that repo, which usually means bots or automated tools.`
  return { headline, detail: `${reason} This is a rough signal and can include the repo owner. ${limits}` }
}

function discoveryAnswer(repos: Repo[], range: Range) {
  const unlisted = "Visits from typed links, apps and email usually have no source."
  const names = referrerNames(repos, range)
  if (sum(repos, "views", range) === 0) return { headline: "No views recorded", detail: "Nobody opened a repo page in this period." }
  if (names.length === 0) return { headline: "GitHub recorded no source", detail: unlisted }
  if (names.length === 1 && names[0] === "github.com")
    return {
      headline: "Only from within GitHub, as far as it shows",
      detail: `The one recorded source is github.com, such as a profile page or GitHub search. No outside sites show up. ${unlisted}`,
    }
  return {
    headline: `From ${list.format(names.slice(0, 3))}${names.length > 3 ? ", among others" : ""}`,
    detail: `These are the sites GitHub recorded, most views first. ${unlisted}`,
  }
}

export function Summary({ repos, range }: { repos: Repo[]; range: Range }) {
  const target = repos.length === 1 ? "this repo" : "these repos"
  const answers = [
    { question: `How many people are cloning or using ${target}?`, ...cloneAnswer(repos, range) },
    { question: `How are people finding ${target}?`, ...discoveryAnswer(repos, range) },
  ]
  return (
    <Card className="gap-4 px-6 py-5">
      <div>
        <h2 className="font-semibold">What this means</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {repos.length === 1 ? repos[0].name : "All repos combined"}, {formatRange(range)}
        </p>
      </div>
      <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
        {answers.map((a) => (
          <div key={a.question}>
            <dt className="text-sm text-muted-foreground">{a.question}</dt>
            <dd className="mt-1">
              <p className="text-lg font-semibold">{a.headline}</p>
              <p className="mt-1 text-sm text-muted-foreground">{a.detail}</p>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
