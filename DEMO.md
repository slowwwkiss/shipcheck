# ShipCheck — Demo video script (<5 minutes)

Audience: Codegeist judges. One story, before → after, with one honest
failure case. All footage is the working app, no mockups.

## Fixture (seed in the demo Jira project, version 2.4.0)

| Key | Type | Status | Assignee | Notes |
|-----|------|--------|----------|-------|
| PROJ-101 | Story | Done | Ana | linked test issue PROJ-105 → has evidence |
| PROJ-102 | Bug, High | In Progress | Ben | the open blocker |
| PROJ-103 | Task | To Do | — (none) | missing owner |
| PROJ-104 | Story | Done | Ana | no links, no label → missing evidence |
| PROJ-105 | Test | Done | Ana | evidence for PROJ-101 |
| PROJ-106 | Story | Done | Ana | in a restricted project → not assessed |

## Script (target 4:00)

**0:00–0:30 — The problem.** "A release manager checks three places before
shipping: open blockers, unassigned work, missing test evidence. Miss one
and a broken release ships." Show the Jira version screen with the six
issues.

**0:30–1:30 — The project page.** Open ShipCheck on the project page, pick
version 2.4.0, run the check. Verdict: NOT READY. Walk the checklist:
PROJ-102 is the blocker, PROJ-103 has no owner, PROJ-104 has no evidence.
Click one issue link to show it opens the source issue.

**1:30–2:15 — The honest failure case.** Point at PROJ-106: "This record
lives in a project I cannot access. ShipCheck marks it not assessed — it
does not guess, and it does not call the release ready." Then fix the
three findings live (assign PROJ-103, resolve PROJ-102 with evidence label,
add `evidence:test-run-42` to PROJ-104), re-run: verdict flips to READY
except PROJ-106 still not assessed → verdict CANNOT_ASSESS. Say the line:
"Ready means everything readable is clean and nothing is hidden."

**2:15–3:15 — The MCP bonus.** In Rovo Studio, ask "Is version 2.4.0 ready
to ship?" Show the agent calling `get-release-readiness` and answering
from the report, then `list-open-blockers` for the stand-up list. Point
out the tools come from the app's own `rovo:mcp` module — not from an MCP
client reading Jira.

**3:15–4:00 — The issue panel + close.** Open PROJ-102: the issue panel
shows it blocks the release. Close: "ShipCheck — one checklist, cited
sources, no invented answers. Built on Forge for software teams."

## Recording notes

- 1080p, system audio off, no copyrighted music, no third-party
  trademarks on screen except Jira/Atlassian (the product itself).
- Upload to YouTube as Public (unlisted is NOT enough — the rules require
  public). Keep the link for the Devpost form.
