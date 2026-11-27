# ShipCheck — Submission checklist (Codegeist 2026)

Deadline: **Tue 22 Dec 2026, 12:00 PM PT = Wed 23 Dec 2026, 03:00 WIB.**
Winners announced ~15 Feb 2027. Prizes paid within 60 days of completed
affidavit. Category: **Apps for Software Teams**. Bonus: **Best app with
Atlassian MCP**.

## 0. Preconditions (parent — agent must not create accounts)

- [ ] Free Atlassian Cloud Developer License (developer.atlassian.com/cloud)
- [ ] Devpost account (codegeist2026.devpost.com) — register for the hackathon
- [ ] A Jira Cloud developer site with a project + a version (fixVersion)
      + a few issues to demo (see DEMO.md for the fixture list)
- [ ] YouTube account for the public demo video (<5 min)

## 1. Deploy the Forge app

```bash
cd ~/workspace/codegeist
npm install
forge login                 # Atlassian account
forge register              # assigns a real app ID — replace the placeholder
                            #   ari:cloud:ecosystem::app/461f12ac-b5f4-4dcd-a080-62cad1b82911
                            #   in manifest.yml
forge lint                  # must pass
forge deploy
forge install               # pick the developer site
forge tunnel                # optional, for live UI testing
```

## 2. Test on the live tenant (do this before recording)

- [ ] Open a Jira issue → ShipCheck panel shows blockers/owner/evidence.
- [ ] Open the project page → pick the demo version → Run check → verdict
      + checklist render with working links.
- [ ] Rovo Studio → connect the ShipCheck MCP server → ask
      "Is version 2.4.0 ready to ship?" → the agent calls
      `get-release-readiness` and answers from the report. Screenshot this
      for the MCP bonus evidence.
- [ ] Confirm the "not assessed" path: an issue in a restricted project
      shows as not assessed, not as ready.

## 3. Share + record

- [ ] Create the installation link (developer.atlassian.com →
      Forge → Distribute your apps → Start sharing your app) and test it
      from a second account / incognito if possible.
- [ ] Record the demo video (<5 min, public on YouTube) following DEMO.md.
- [ ] Write the Devpost submission: category = Apps for Software Teams;
      bonus = Best app with Atlassian MCP (attach the Rovo Studio
      screenshot + describe the three tools); explain the tech requirement
      (Forge app, `rovo:mcp` module exposing read-only actions); include
      the installation link + setup instructions + repo link.

## 4. Submit

- [ ] Submit on Devpost before 22 Dec 2026, 12:00 PM PT (23 Dec 03:00 WIB).
      Do not wait for the final hour — a private video or an incomplete
      form is the classic way to lose.
