# ShipCheck — Forge pipeline log

App: ShipCheck (Atlassian Codegeist 2026 — Apps for Software Teams + Best app with Atlassian MCP)
Repo dir: ~/workspace/codegeist/
Date: 27 Nov 2026 (WIB)
Forge account: erjeganteng3@gmail.com
Developer site: https://erjeganteng3.atlassian.net (Jira, space shipcheck-dev, project KAN)
API token: ~/workspace/codegeist/.forge-token (mode 600, expires 4 Dec 2026) — value NEVER written here or anywhere else.

## Results

- **App ID (registered):** `ari:cloud:ecosystem::app/71f3404f-d2a3-4728-917d-5d45e4eac32e`
- **Developer Space:** `shipcheck-dev` (created during register)
- **Deploy:** SUCCESS — version 2.0.0 to the `development` environment, `forge lint` clean (0 issues)
- **Install:** SUCCESS — installed in Jira on erjeganteng3.atlassian.net (development env, scope `read:jira-work`)
- **Live test in tenant (27 Nov 16:23–16:27 WIB, v2.0.0):** found 2 bugs — project page `data.map is not a function` (real bug, wrong endpoint) and issue panel not showing (Forge click-to-show behaviour, not a bug). **Fixed + re-deployed as v2.1.0, install --upgrade done** — see "Bug fixes — 27 Nov 2026" below. **Live RE-TEST still needed** (browser task, corrected procedure in that section).
- **Rovo:** NOT available on this tenant — Jira Free excludes Rovo, and the org is registered with a gmail.com address (second blocker). No trial/upgrade started. See "ROVO" in the bug-fix section below.

## Step log

1. **Forge CLI** — `forge` not on PATH; used local `./node_modules/.bin/forge` (@forge/cli 16.0.0, already in devDependencies). No install needed.
2. **`forge login`** — FAILED, two separate causes:
   - `EPERM: operation not permitted, chown '.../.config/@forge/cli-nodejs/config.json.tmp-...'` — the `atomically`/`conf` writer chowns the temp config file to the existing config.json owner (uid 0, gid 65534 nogroup); chown to gid 65534 fails in this user namespace. Fix: `chown -R 0:0 ~/.config/@forge/` (and later `~/.config/PERMISSIONS_LINTER-nodejs/` for the same reason during deploy lint).
   - After the chown fix: `Error: Prompts can not be meaningfully rendered in non-TTY environments` — `forge login` is interactive and cannot run without a TTY. Workaround: skip `forge login` entirely; all commands accept `FORGE_EMAIL` + `FORGE_API_TOKEN` env vars (read from `.forge-token`) and authenticate fine.
3. **`forge settings set usage-analytics false`** — SUCCESS (required before any `--non-interactive` command).
4. **`forge register ShipCheck --non-interactive -y`** — FAILED: account was not a member of any Developer Space; register tried to create one but needs a name, and `--non-interactive` cannot prompt. `forge developer-spaces` has only a `list` subcommand (no create). Fix: ran register inside `script -qec` (util-linux pseudo-TTY) and piped the space name `shipcheck-dev` on stdin. Result: Developer Space `shipcheck-dev` created, app registered, manifest.yml `app.id` updated automatically to the real ID above.
5. **Manifest lint fixes (5 errors from `forge lint`)** — all fixed in manifest.yml:
   - Function key `get-release-readiness-fn` (24 chars) exceeded the 23-char limit → renamed to `release-readiness-fn` (function module key + the action's `function:` reference).
   - One description exceeded 255 chars → shortened the `get-release-readiness` action description.
   - `jira:issuePanel` (and `jira:projectPage`) required an `icon` → added `icon: https://raw.githubusercontent.com/primer/octicons/main/icons/check-16.svg` (Primer Octicons check, verified HTTP 200) to both.
   - `action` required-properties error → cascade from the invalid function-key reference; cleared after the rename.
   - `app` must not have a `name` property → removed `name: ShipCheck` from the `app:` section (the name lives in the registration, not the manifest).
   - Re-ran `forge lint`: **No issues found.**
   - Also updated the stale "PLACEHOLDER" comment at the top of manifest.yml.
6. **`forge deploy --non-interactive`** — SUCCESS on attempt 1 (after an earlier attempt was lost to a service restart and one hit a tunnel timeout). Output: lint clean, packaging → uploading → validating → `✔ Deployed ShipCheck to the development environment` (v2.0.0). Note from deploy: "We've detected new scopes or egress URLs in your app. Run forge install --upgrade and restart your tunnel to put them into effect." + "version 2.0.0 is eligible for the Runs on Atlassian program."
7. **`forge install -s erjeganteng3.atlassian.net -p Jira -e development --confirm-scopes --non-interactive`** — SUCCESS on attempt 1. First attempt without `-e` failed with MISSING_INPUT (environment required in non-interactive mode). Output: scopes `read:jira-work`, `✔ Install in Jira complete!`

## Environment quirks (for future Forge runs)

- **Egress proxy is slow (4–9s per request)**; the Forge CLI's proxy-tunnel handshake times out at 5s (`Connection to establish proxy tunnel timed out after 5000ms`). Flaky: retry in a loop (5 attempts, 10s sleep) — it gets through. Direct (no-proxy) internet does NOT work; the proxy is the only egress.
- **Config chown EPERM**: any Forge config file owned by gid 65534 (nogroup) breaks the CLI's atomic config writer. If a new config dir appears (e.g. another `*-nodejs` dir under ~/.config), `chown -R 0:0` that dir.
- **Non-TTY**: `forge login` and any interactive prompt fail. Use `--non-interactive` + env vars, and `script -qec` + piped stdin when a prompt value is unavoidable.
- **Token expiry:** the API token in `.forge-token` expires 4 Dec 2026. Any Forge work after that needs a fresh token (create via browser, save value to `.forge-token` mode 600).

## Remaining (NOT done in this task) — updated 27 Nov ~16:45 WIB, see "Bug fixes" section below for the new state

- Live RE-TEST in the tenant (browser task for parent) with the CORRECTED procedure: KAN project page (version picker must list versions now) + KAN-1 issue panel via the ••• menu / ShipCheck button (it never auto-shows).
- Rovo Studio live test: BLOCKED — Jira Free excludes Rovo (tenant limitation, no trial/upgrade started).
- Demo video (<5 min, per DEMO.md) + upload to public YouTube.
- GitHub repo for codegeist (none exists yet).
- Submit on Devpost before **23 Dec 2026 03:00 WIB** — Software Teams category + MCP bonus (Rovo Studio screenshot as evidence).
- Do NOT submit to Devpost from this task; do NOT create new accounts; do NOT pay anything.

## Bug fixes — 27 Nov 2026, ~16:28–16:45 WIB (follow-up to live test 16:23–16:27 WIB)

Live test found 2 bugs on v2.0.0. Fixed, re-tested, re-deployed as **v2.1.0**,
installed/upgraded on erjeganteng3.atlassian.net.

### BUG 1 — Project page: "data.map is not a function" (REAL CODE BUG, fixed)

- Root cause: `src/jira.ts` `getProjectVersions` called
  `GET /rest/api/3/project/{key}/version` (SINGULAR). Per the official Jira
  REST API docs that endpoint is the **paginated** variant — it returns a
  PageBeanVersion OBJECT (`{ values: [...], ... }`), not an array. So
  `data.map(...)` threw "data.map is not a function", the version picker
  stayed empty ("No options") and Run stayed disabled. Verified against
  https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-project-versions/
- Fix: endpoint changed to `/rest/api/3/project/{key}/versions` (PLURAL),
  which returns a plain `array<Version>`. Added a defensive exported pure
  parser `parseProjectVersions(data, projectKey)` that throws a clear
  "unexpected response shape" error if Jira ever returns a non-array
  payload again, instead of a bare TypeError.
- Regression tests added to `tests/readiness.test.ts` (2 tests): accepts a
  versions array; rejects a paginated object with /unexpected response shape/.

### BUG 2 — Issue panel never appears on KAN-1 (NOT a code bug — Forge platform behaviour)

- Investigation: checked `src/ui-resolver.ts` (`getIssueReadiness` defined,
  `handler = resolver.getDefinitions()`), `src/frontend/issue-panel.tsx`
  (reads `context.extension.issue.key`, invokes `getIssueReadiness`,
  handles loading/error/not-assessed), `src/frontend/invoke-utils.ts`
  (unwrap handles wrapped/unwrapped), and the manifest
  (`jira:issuePanel` key `shipcheck-issue-panel`, resource `issue-panel`
  → `src/frontend/issue-panel.tsx`, resolver function `ui-resolver`,
  `render: native`, title + icon present). All correct and consistent with
  the project page, which mounts and invokes the same resolver fine.
  `evaluateIssue` returns exactly `{ check, blockers, missingOwner,
  missingEvidence }`, matching the panel's expected shape.
- Root cause (official Forge docs,
  https://developer.atlassian.com/platform/forge/manifest-reference/modules/jira-issue-panel/):
  "The `jira:issuePanel` module adds an issue panel to a Jira issue **when a
  configured button is clicked**." The panel NEVER auto-displays. The
  content shows above the Activity panel only after the user clicks the
  app's button — the title appears in the issue view's ••• menu, and the
  icon is a button that adds the panel. "Only users with permission to edit
  the Jira issue can see the configured button." The live test opened KAN-1
  and looked at the sidebar without clicking the ShipCheck button, so the
  panel never mounted. "View app actions" listing ShipCheck with a
  checkmark confirms the app IS installed and registered. Forge cannot
  auto-show an issue panel (feature request FRGE-734); no code change can
  fix this.
- No code change made for BUG 2. Correct re-test procedure: open KAN-1 →
  click the ••• menu (or the ShipCheck app icon button below the issue
  heading) → select ShipCheck → the panel appears above Activity and runs
  `getIssueReadiness`.

### ROVO — cannot be tested on this tenant (tenant limitation, NOT a bug)

- Investigated: Rovo Studio unreachable (`/rovo`, `/rovo/studio` dead links,
  nothing in the app switcher, empty search) because **Rovo is NOT included
  on the Jira Free plan** — confirmed by Atlassian's own pricing/licensing
  pages (quoted by multiple sources): "Rovo AI isn't included on Free, it
  starts on the paid plans." Free = no Rovo, no agents, no MCP server.
  Standard includes Rovo (25 credits/user/month); Rovo Studio needs
  Premium (70 credits). Second independent blocker: Rovo "is not switched
  on for sites registered with a gmail.com or outlook.com address; the
  organisation admin needs a verified business domain" — this org is
  registered with erjeganteng3@gmail.com.
- NO upgrade, NO trial started, NO payment made (per task orders). The only
  free route would be a Standard/Premium trial, which converts to paid —
  that is a user/parent decision, not taken here.
- Consequence for Codegeist: the `rovo:mcp` module + 3 actions are declared
  and lint-clean, but a live Rovo Studio screenshot as MCP-bonus evidence
  CANNOT be produced from this tenant. The MCP bonus case rests on the
  manifest/actions + the deterministic engine, unless a trial is approved
  separately.

### Verification (this run)

- `npm test`: **17/17 PASS** (15 existing + 2 new parseProjectVersions
  regression tests).
- `forge lint --non-interactive`: **No issues found** (0 issues).
- `forge deploy --non-interactive`: SUCCESS on attempt 1 → **v2.1.0** to the
  development environment (log: forge-deploy-2.log).
- `forge install --upgrade -s erjeganteng3.atlassian.net -p Jira -e development --confirm-scopes --non-interactive`:
  SUCCESS on attempt 1 → "Site is already at the latest version" (log:
  forge-install-2.log). Tenant now runs v2.1.0.

### Remaining (updated)

- Live RE-TEST in the tenant (browser task for parent), with the corrected
  procedure: (1) KAN project page → version picker must now list versions,
  Run enabled, check returns a verdict; (2) open KAN-1 → click ••• menu /
  ShipCheck button → panel appears above Activity with the issue check.
- Rovo Studio live test: BLOCKED by the Free-plan tenant limitation above.
- Demo video (<5 min, per DEMO.md) + upload to public YouTube.
- GitHub repo for codegeist (none exists yet).
- Submit on Devpost before **23 Dec 2026 03:00 WIB** — Software Teams
  category + MCP bonus (note the Rovo evidence limitation above).
- Do NOT submit to Devpost from this task; do NOT create new accounts; do
  NOT pay anything.
