# ShipCheck — Privacy Policy

Effective date: 27 November 2026
Contact: erjeganteng3@gmail.com

## What ShipCheck is

ShipCheck is a Forge app for Jira. It gives a deterministic release-readiness
verdict for a Jira version: open blockers, unassigned work, and missing test
evidence, each cited to its source issue.

## What data ShipCheck accesses

When a user opens the ShipCheck panel or project page, or invokes a ShipCheck
MCP tool, the app reads Jira issue data through the Jira REST API under the
`read:jira-work` scope only: issue keys, summaries, statuses, assignees, fix
versions, and the links and labels used as evidence. It reads only the data
needed to produce the readiness verdict for the version or issue requested.

## What data ShipCheck stores

None. ShipCheck has no database and no persistent storage of any kind. Data
is processed in memory for the single request that asked for it and then
discarded. Nothing is cached beyond that request, and no user account IDs are
copied into any system of ours.

## What data ShipCheck shares

None. ShipCheck sends no data to any third party. It runs no analytics and
no tracking.

## Changes

If this policy changes, the updated version will be published here.
