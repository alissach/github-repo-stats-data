"""Combine the CSVs on the data branch into one JSON file for the dashboard.

Usage: python build_dashboard_data.py <data-branch-checkout-dir> <output.json>

Repos are discovered from the folder layout, so tracking a new repo in the
workflow is enough to make it show up.
"""

import csv
import json
import pathlib
import re
import sys

# Shown first in this order. The dashboard opens on the first one.
# Other repos follow, oldest data first.
PINNED = ["job-scraper-to-airtable"]

SNAPSHOT = re.compile(r"^(\d{4}-\d{2}-\d{2})_\d+_top_(paths|referrers)_snapshot\.csv$")


def read_csv(path: pathlib.Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def read_totals(path: pathlib.Path, column: str) -> list[list]:
    """Running total per day. The action writes no file while the total is 0."""
    if not path.exists():
        return []
    return sorted([row["time_iso8601"][:10], int(row[column])] for row in read_csv(path))


def load_repo(repo_dir: pathlib.Path) -> dict:
    data_dir = repo_dir / "ghrs-data"
    # One [date, views, visitors, clones, cloners] row per day
    daily = [
        [
            row["time_iso8601"][:10],
            int(row["views_total"]),
            int(row["views_unique"]),
            int(row["clones_total"]),
            int(row["clones_unique"]),
        ]
        for row in read_csv(data_dir / "views_clones_aggregate.csv")
    ]

    # GitHub reports referrers and paths as rolling 14-day totals. Keep the last
    # snapshot of each day. The action writes no file when GitHub reports none.
    snapshots: dict[str, dict[str, list]] = {"paths": {}, "referrers": {}}
    for path in sorted((data_dir / "snapshots").glob("*.csv")):
        match = SNAPSHOT.match(path.name)
        if not match:
            continue
        day, kind = match.groups()
        key = "url_path" if kind == "paths" else "referrer"
        snapshots[kind][day] = [
            [row[key], int(row["views_total"]), int(row["views_unique"])]
            for row in read_csv(path)
        ]

    return {
        "name": repo_dir.name,
        "owner": repo_dir.parent.name,
        "daily": sorted(daily),
        **snapshots,
        "stars": read_totals(data_dir / "stargazers.csv", "stars_cumulative"),
        "forks": read_totals(data_dir / "forks.csv", "forks_cumulative"),
    }


def main() -> None:
    root, output = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    repos = [
        load_repo(csv_path.parent.parent)
        for csv_path in sorted(root.glob("*/*/ghrs-data/views_clones_aggregate.csv"))
    ]
    if not any(repo["daily"] for repo in repos):
        sys.exit(f"no traffic data found in {root}")
    # A stable order also keeps each repo's chart color when a repo is added
    repos.sort(
        key=lambda r: (
            PINNED.index(r["name"]) if r["name"] in PINNED else len(PINNED),
            r["daily"][0][0] if r["daily"] else "9999",
            r["name"],
        )
    )
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps({"repos": repos}, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {output} ({len(repos)} repos)")


if __name__ == "__main__":
    main()
