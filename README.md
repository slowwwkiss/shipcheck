# ShipCheck — Release Readiness for Jira

A Forge app for **Atlassian Codegeist 2026** — category **Apps for Software Teams**,
bonus target **Best app with Atlassian MCP**.

## The problem

A release manager checks three sources by hand before shipping: open
blockers, unassigned work, and missing test evidence. A wrong "all good"
ships a broken release. ShipCheck turns that manual check into one cited
checklist with a verdict a human can act on.

## What it does

Given a Jira project + fixVersion, ShipCheck returns:

- **Unresolved blockers** — unresolved High/Highest-priority bugs in scope,
  and unresolved issues that block an in-scope issue (each with a link).
- **Missing owners** — unresolved issues with no assignee.
- **Missing evidence** — resolved issues about to ship with no linked issue
  and no `evidence:*` label.
- **Open work** — unresolved issues that are not blockers.
- **Not assessed** — records the user cannot read (permission denied).
  ShipCheck never invents an answer and never treats an unreadable record
  as a clean bill of health.
- **Verdict:** `READY` / `NOT_READY` / `CANNOT_ASSESS` / `EMPTY_SCOPE`.

## Surfaces

- **Jira issue panel** — what this issue contributes: its blockers, owner,
  evidence.
- **Jira project page** — pick a version, run the check, get the full
  checklist with links.
- **Rovo MCP tools** (`rovo:mcp`, module `shipcheck-mcp`) — the same checks
  as tools any MCP-compatible agent can call:
  - `get-release-readiness` {projectKey, versionName} — full report.
  - `get-issue-blockers` {issueKey} — blockers for one issue.
  - `list-open-blockers` {projectKey, versionName} — compact blocker list.
  All three are read-only (`actionVerb: GET`). No Forge LLM calls anywhere
  in this app, so there are no LLM charges.

## Evidence convention

An issue counts as having evidence when it has at least one linked issue
**or** a label starting with `evidence:` (for example
`evidence:test-run-42`). Teams mark test / deployment evidence with that
label. Confluence remote links are not counted (they need one extra REST
call per issue) — see "Limitations".

## Tech

- TypeScript, Forge UI Kit (`@forge/react`), `@forge/api` (`asUser`, so the
  app only ever sees what the installing user can see), `@forge/resolver`.
- Runtime `nodejs24.x`. Scope: `read:jira-work` only.
- The readiness engine (`src/readiness.ts`) is pure TypeScript with no
  Forge imports — it is unit-tested without a tenant (see `tests/`).

## Verify locally (no Atlassian account needed)

```bash
npm install
npm test        # tsc build + node --test: engine cases + MCP handlers
npx @forge/cli lint   # manifest + code lint (works offline)
```

## Deploy (needs an Atlassian developer account — parent step)

See [SUBMISSION.md](SUBMISSION.md). Short version: `forge register`
(replaces the placeholder app ID in `manifest.yml`), `forge deploy`,
`forge install`, share the installation link, record the <5 min demo video,
submit on Devpost before **22 Dec 2026, 12:00 PM PT (23 Dec 03:00 WIB)**.

## Limitations (honest)

- Confluence remote links are not counted as evidence (see above).
- Jira search is capped at 500 issues per check (5 pages × 100).
- The app has not been tested against a live tenant yet — the deploy step
  in SUBMISSION.md is where that happens. UI rendering and Jira REST calls
  are verified by code review + unit tests only.
