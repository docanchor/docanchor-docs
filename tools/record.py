"""Record what the real checker says about the edits that the website shows.

Usage: python3 tools/record.py <path to a clone of docanchor/docanchor>

It writes site/recorded.js, the numbers marked with data-n and the tables in the pages, and site/llms-full.txt.
Every verdict and every benchmark number on the site comes from here; none is typed by hand."""

import html
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

SITE = Path(__file__).resolve().parent.parent / "site"
SNIPPETS = {
    "Python": ("limits.py", '''def limit(plan):
    base = 100
    if plan == "team":
        return base * 5
    return base


def label(plan):
    return plan.title()'''),
    "TypeScript": ("limits.ts", '''export function limit(plan: string): number {
  const base = 100;
  if (plan === "team") {
    return base * 5;
  }
  return base;
}

export const label = (plan: string) => plan.trim();'''),
    "JavaScript": ("limits.js", '''export function limit(plan) {
  const base = 100;
  if (plan === "team") {
    return base * 5;
  }
  return base;
}

export const label = (plan) => plan.trim();'''),
    "Go": ("limits.go", '''func Limit(plan string) int {
	base := 100
	if plan == "team" {
		return base * 5
	}
	return base
}

func Label(plan string) string {
	return strings.TrimSpace(plan)
}'''),
    "Rust": ("limits.rs", '''pub fn limit(plan: &str) -> u32 {
    let base = 100;
    if plan == "team" {
        return base * 5;
    }
    base
}

pub fn label(plan: &str) -> &str {
    plan.trim()
}'''),
    "Java": ("Limits.java", '''class Limits {
  static int limit(String plan) {
    int base = 100;
    if (plan.equals("team")) {
      return base * 5;
    }
    return base;
  }

  static String label(String plan) { return plan.trim(); }
}'''),
    "Kotlin": ("Limits.kt", '''fun limit(plan: String): Int {
    val base = 100
    if (plan == "team") {
        return base * 5
    }
    return base
}

fun label(plan: String) = plan.trim()'''),
    "C": ("limits.c", '''int limit(const char *plan) {
  int base = 100;
  if (strcmp(plan, "team") == 0) {
    return base * 5;
  }
  return base;
}

const char *label(const char *plan) { return plan; }'''),
    "C++": ("limits.cpp", '''int Limits::limit(const std::string& plan) {
  int base = 100;
  if (plan == "team") {
    return base * 5;
  }
  return base;
}

std::string Limits::label(const std::string& plan) { return plan; }'''),
    "C#": ("Limits.cs", '''class Limits {
  public static int Limit(string plan) {
    var bottom = 100;
    if (plan == "team") {
      return bottom * 5;
    }
    return bottom;
  }

  public static string Label(string plan) => plan.Trim();
}'''.replace("bottom", "start")),
    "Swift": ("Limits.swift", '''func limit(plan: String) -> Int {
    let base = 100
    if plan == "team" {
        return base * 5
    }
    return base
}

func label(plan: String) -> String { return plan }'''),
    "Ruby": ("limits.rb", '''def limit(plan)
  base = 100
  if plan == "team"
    return base * 5
  end
  base
end

def label(plan)
  plan.strip
end'''),
    "PHP": ("limits.php", '''<?php
function limit(string $plan): int {
    $base = 100;
    if ($plan === "team") {
        return $base * 5;
    }
    return $base;
}

function label(string $plan): string { return trim($plan); }'''),
}
EDITS = ["comment", "move", "neighbor", "rule", "rename"]
HEADER = {"Python": "# ", "Ruby": "# "}


def cited(text: str) -> tuple[int, int]:
    lines = text.split("\n")
    first = next(i for i, line in enumerate(lines) if re.search(r"\blimit\(", line, re.I))
    blank = next(i for i in range(first, len(lines)) if not lines[i].strip())
    return first + 1, blank


def edit(language: str, kind: str, text: str) -> str:
    mark, lines = HEADER.get(language, "// "), text.split("\n")
    first, _ = cited(text)
    indent = re.match(r"\s*", lines[first])[0]
    if kind == "comment":
        return "\n".join([*lines[:first], f"{indent}{mark}Teams share one budget.", *lines[first:]])
    if kind == "move":
        at = 1 if language == "PHP" else 0
        return "\n".join([*lines[:at], f"{mark}Copyright Example Ltd.", f"{mark}SPDX-License-Identifier: MIT", "", *lines[at:]])
    if kind == "neighbor":
        head, tail = "\n".join(lines[:cited(text)[1]]), "\n".join(lines[cited(text)[1]:])
        return head + re.sub(r"\blabel\b", "title", tail).replace("Label", "Title")
    if kind == "rule":
        return text.replace("* 5", "* 10")
    return re.sub(r"\blimit\(", "quota(", re.sub(r"\bLimit\(", "Quota(", text))


class Project:
    def __init__(self, checker: Path, folder: Path):
        self.checker, self.folder = checker, folder
        folder.mkdir(parents=True, exist_ok=True)

    def run(self, *args: str) -> str:
        result = subprocess.run([sys.executable, str(self.checker), args[0], "--root", str(self.folder), *args[1:]],
                                capture_output=True, text=True, check=False)
        if result.returncode:
            raise SystemExit(f"{args}: {result.stderr or result.stdout}")
        return result.stdout.strip()


def languages(checker: Path, base: Path) -> dict:
    out = {}
    for language, (name, text) in SNIPPETS.items():
        out[language] = {"file": name, "code": text, "lines": cited(text), "edits": {}}
        for kind in EDITS:
            project = Project(checker, base / re.sub(r"\W", lambda m: str(ord(m[0])), language) / kind)
            docs = project.folder / "docs/architecture"
            docs.mkdir(parents=True)
            first, last = cited(text)
            (project.folder / name).write_text(text + "\n", encoding="utf-8")
            (docs / "limits.md").write_text(f"# Which limit applies?\n\nTeams get five times the base limit.\n\n**Evidence:** [limit](../../{name}#L{first}-L{last}).\n", encoding="utf-8")
            (docs / "map.json").write_text(json.dumps({"version": 1, "pages": [
                {"id": "LIMITS", "path": "limits.md", "kind": "runtime", "owner": "example", "reviewState": "draft",
                 "verifiedCommit": None, "covers": [name]}]}), encoding="utf-8")
            project.run("sync", "--all")
            changed = edit(language, kind, text)
            (project.folder / name).write_text(changed + "\n", encoding="utf-8")
            line = project.run("status")
            repaired = project.run("fix-anchors") if "evidence-moved" in line else ""
            link = re.search(r"#L\d+-L\d+", (docs / "limits.md").read_text(encoding="utf-8"))[0]
            out[language]["edits"][kind] = {"code": changed, "status": line.split("\n"), "repair": repaired.split("\n") if repaired else [], "link": link}
    return out


def orders(repo: Path, checker: Path, base: Path) -> dict:
    """The order example: one page, one cited function, five edits."""
    source = repo / "examples/order-service"
    text = (source / "order_service.py").read_text(encoding="utf-8")
    changes = {
        "comment": text.replace("    with connection:\n", "    # One transaction: insert, then read back.\n    with connection:\n"),
        "move": text.replace("import sqlite3\n", "import logging\nimport sqlite3\n\nlog = logging.getLogger(__name__)\n"),
        "neighbor": text.replace('print(f"Order {first}; repeated', 'print(f"Saved {first}; repeated'),
        "storage": text.replace("CHECK(quantity > 0)", "CHECK(quantity BETWEEN 1 AND 99)"),
        "rule": text.replace("quantity <= 0:", "quantity <= 0 or quantity > 99:"),
    }
    out = {"code": text, "edits": {}}
    for kind in [*changes, "file"]:
        folder = base / "orders" / kind
        shutil.copytree(source, folder)
        project = Project(checker, folder)
        git = ["git", "-C", str(folder), "-c", "user.name=x", "-c", "user.email=x@example.invalid"]
        subprocess.run(["git", "init", "-q", str(folder)], check=True)
        project.run("sync", "--all")
        subprocess.run([*git, "add", "-A"], check=True)
        subprocess.run([*git, "commit", "-qm", "base"], check=True)
        if kind == "file":
            subprocess.run([*git, "mv", "order_service.py", "orders.py"], check=True)
            changed = text
        else:
            changed = changes[kind]
            assert changed != text, kind
            (folder / "order_service.py").write_text(changed, encoding="utf-8")
        before = project.run("status")
        repair = project.run("fix-anchors") if "moved" in before or kind == "file" else ""
        page = (folder / "docs/architecture/runtime/submit-order.md").read_text(encoding="utf-8")
        out["edits"][kind] = {"code": changed, "status": before.split("\n"), "repair": repair.split("\n") if repair else [],
                              "after": project.run("status").split("\n"),
                              "link": re.search(r"\[submit_order\]\((?:\.\./)+([^)]+)\)", page)[1]}
    return out


def session(repo: Path, checker: Path, base: Path) -> dict:
    """What the hooks say in one agent session on the order example."""
    folder = base / "session" / "orders"
    shutil.copytree(repo / "examples/order-service", folder)
    git = ["git", "-C", str(folder), "-c", "user.name=x", "-c", "user.email=x@example.invalid"]
    project = Project(checker, folder)
    subprocess.run(["git", "init", "-q", str(folder)], check=True)
    project.run("sync", "--all")
    subprocess.run([*git, "add", "-A"], check=True)
    subprocess.run([*git, "commit", "-qm", "base"], check=True)
    env = {"PATH": os.environ["PATH"], "HOME": str(base / "home"), "CLAUDE_PROJECT_DIR": str(folder), "CLAUDE_PLUGIN_DATA": str(base / "data")}

    def hook(event: str, **payload) -> str:
        done = subprocess.run([sys.executable, str(checker), "hook", event], input=json.dumps({"cwd": str(folder), "session_id": "s", **payload}),
                              capture_output=True, text=True, env=env, check=True)
        if not done.stdout.startswith("{"):
            return done.stdout.strip()
        data = json.loads(done.stdout)
        special = data.get("hookSpecificOutput", {})
        return data.get("systemMessage") or special.get("additionalContext") or special["permissionDecisionReason"]

    source = folder / "order_service.py"
    out = {"start": hook("session-start", source="startup"),
           "open": hook("file-pointer", tool_name="Read", tool_input={"file_path": str(source)})}
    source.write_text(source.read_text(encoding="utf-8").replace("import sqlite3\n", "import logging\nimport sqlite3\n"), encoding="utf-8")
    out["moved"] = hook("stop")
    source.write_text(source.read_text(encoding="utf-8").replace("quantity <= 0:", "quantity <= 0 or quantity > 99:"), encoding="utf-8")
    out["changed"] = hook("stop")
    subprocess.run([*git, "add", "-A"], check=True)
    out["commit"] = hook("commit-gate", tool_name="Bash", tool_input={"command": 'git commit -m "limit quantity"'})
    out["brief"] = project.run("brief", "--page", "FLOW-001")
    return out


def table(rows: list[list]) -> str:
    return "".join("<tr>" + "".join(f"<td>{cell:,}</td>" if isinstance(cell, int) else f"<td>{cell}</td>" for cell in row) + "</tr>\n" for row in rows)


def fill_pages(repo: Path, version: str) -> None:
    """Numbers and tables in the HTML, from the raw results in the main repository."""
    def result(name: str) -> dict:
        return json.loads((repo / f"benchmarks/results/{name}.json").read_text(encoding="utf-8"))

    history, first, speed = result("history"), result("history-first-run")["total"], result("deterministic")
    total, words = history["total"], result("query")["summary"]
    names = {"c++": "C++", "c#": "C#", "php": "PHP", "typescript": "TypeScript", "javascript": "JavaScript"}

    def of(part: int, whole: int) -> str:
        return f"{part:,} of {whole:,}"

    def percent(part: int, whole: int) -> str:
        """Rounded down, so that 99.96% never becomes 100%."""
        return f"{part * 1000 // whole / 10:g}%"

    own = speed["footprint"]["sessionMaps"]["this repository"]
    tests = sum(len(re.findall(r"^    def test_", path.read_text(encoding="utf-8"), re.M)) for path in (repo / "tests").glob("test_*.py"))
    values = {
        "version": version, "release": "v" + version.partition("-")[0], "placed": of(total["placed"], total["unchanged"]), "detected": of(total["detected"], total["changed"]),
        "plainRight": f"{total['unchanged'] - total['unchangedLinkWrong']:,}", "plainShare": percent(total["unchangedLinkWrong"], total["unchanged"]),
        "missed": str(total["changed"] - total["detected"]), "falseAlarms": str(total["unchanged"] - total["placed"]),
        "firstRate": percent(first["placed"], first["unchanged"]), "firstPlaced": of(first["placed"], first["unchanged"]),
        "firstDetected": of(first["detected"], first["changed"]), "mapBytes": f"{own['mapBytes']:,}", "bookBytes": f"{own['handbookBytes']:,}", "tests": str(tests),
    }

    def link(row: dict, commit: str) -> str:
        return f'<a href="https://github.com/{row["repository"]}/tree/{commit}">{row["repository"]}</a>'

    def language(row: dict) -> str:
        return names.get(row["language"], row["language"].capitalize())

    def loaded(label: str, item: dict) -> list:
        return [label, item["bytes"], f"{item['recall'] * 100:.0f}%"]

    tables = {
        "history": [[link(row, row["new"]), language(row), row["functions"], of(row["unchangedLinkWrong"], row["unchanged"]), of(row["placed"], row["unchanged"]),
                     of(row["detected"], row["changed"]), of(row["goneFlagged"], row["gone"])] for row in history["rows"]],
        "languages": [[language(row), link(row, row["commit"]), row["functions"], of(row["detected"], row["real"]), of(row["flagged"], row["harmless"]),
                       of(row["rangeHashFlagged"], row["harmless"])] for row in result("languages")["rows"]],
        "speed": [[row["files"], row["pages"], f"{row['statusMs']} ms", f"{row['stopHookMs']} ms", f"{row['syncMs']} ms", f"{row['checkMs']} ms", f"{row['mapBytes']:,} B"]
                  for row in speed["performance"]],
        "query": [loaded("The whole handbook", words["handbook"]), loaded("Whole pages of the first 3 sections", words["top3"]["wholePages"]),
                  loaded("The first 3 sections", words["top3"]["sections"]), loaded("The first 5 sections", words["top5"]["sections"])],
    }
    for page in ("index.html", "benchmarks/index.html", "docs/index.html"):
        text = (SITE / page).read_text(encoding="utf-8")
        text = re.sub(r'(data-n="(\w+)"[^>]*>)[^<]*', lambda m: m[1] + values[m[2]], text)
        text = re.sub(r"(<!-- (\w+) -->).*?(<!-- /\2 -->)", lambda m: m[1] + "\n" + table(tables[m[2]]) + m[3], text, flags=re.S)
        (SITE / page).write_text(text, encoding="utf-8")
    parts = ["DOCANCHOR: THE GUIDE AND THE BENCHMARKS AS PLAIN TEXT\n\nSource: https://github.com/docanchor/docanchor (MIT license)."]
    for page in ("docs/index.html", "benchmarks/index.html"):
        text = re.search(r"<main.*?</main>", (SITE / page).read_text(encoding="utf-8"), re.S)[0]
        text = re.sub(r"<nav.*?</nav>|<button.*?</button>|<!--.*?-->", "", text, flags=re.S)
        text = re.sub(r"</t[dh]>\s*<t[dh]>", " | ", text)
        text = re.sub(r"<h[123][^>]*>", "\n\n## ", text)
        text = re.sub(r"<li[^>]*>", "\n- ", text)
        text = re.sub(r"</(p|tr|h1|h2|h3|pre|div)>", "\n", text)
        parts.append(re.sub(r"\n{3,}", "\n\n", html.unescape(re.sub(r"<[^>]+>", "", text))).strip())
    (SITE / "llms-full.txt").write_text("\n\n\n".join(parts) + "\n", encoding="utf-8")


def main() -> int:
    repo = Path(sys.argv[1]).resolve()
    checker = repo / "plugins/docanchor/scripts/docanchor.py"
    version = json.loads((repo / "plugins/docanchor/.claude-plugin/plugin.json").read_text(encoding="utf-8"))["version"]
    history = json.loads((repo / "benchmarks/results/history.json").read_text(encoding="utf-8"))
    stars = {row["name"]: row["stars"] for row in json.loads((repo / "benchmarks/history-repos.json").read_text(encoding="utf-8"))}
    keep = ("repository", "set", "language", "functions", "unchanged", "placed", "changed", "detected", "gone", "goneFlagged", "lineLinkWrong", "unchangedLinkWrong", "old", "new")
    rows = [dict({key: row[key] for key in keep}, stars=stars[row["repository"]]) for row in history["rows"]]
    with tempfile.TemporaryDirectory() as temporary:
        base = Path(temporary)
        data = {"version": version, "orders": orders(repo, checker, base), "session": session(repo, checker, base), "languages": languages(checker, base),
                "history": {"sets": history["sets"], "total": history["total"], "rows": rows}}
    (SITE / "recorded.js").write_text("/* Written by tools/record.py. Do not edit. */\nwindow.DOCANCHOR = "
                                      + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    fill_pages(repo, version)
    print(f"recorded docanchor {version}: {len(data['languages'])} languages, {len(rows)} repositories")
    return 0


if __name__ == "__main__":
    sys.exit(main())
