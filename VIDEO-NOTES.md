# ShipCheck demo — VIDEO-NOTES.md

## Status (27 Nov 2026, ~11:20 WIB)

**DONE. `~/workspace/codegeist/demo.mp4` exists and is verified.**
Duration **191.67s (3:11.67)**, size **12,969,109 bytes (~13.0 MB)**,
1920×1080, 30fps, H.264 + AAC. Under the 5:00 limit. Clip order:
clip1-hook 18.00s, clip2-project 30.00s, clip3-fix 28.00s,
clip4a-code 43.67s, clip4b-terminal 38.43s, clip4c-validator 8.57s,
clip5-panel 22.00s, endcard 3.00s. Voiceover offsets verified against
the measured clip boundaries (VO1 at 0.2s, VO2 at 18.5s, VO3 at 48.5s,
VO4a at 76.5s, VO4b at 120.17s, **VO4c at 125.20s**, VO5 at 167.17s);
VO audible at -28 to -29 dB in every VO zone (volumedetect at
t=30/90/125–163/170). Frames verified in the final file: t=10 List
(3 unassigned), t=40 verdict pre-fix (3 without owner), t=55 Details
Assignee erje ganteng3, t=70 verdict post-fix (2 without owner, KAN-2 +
KAN-3 only), t=100 code, t=140 terminal, t=162 validator ALL CHECKS
PASSED, t=175 panel "Ready to ship", t=190 end card. The four Jira
clips were built as a screenshot montage (see deviation 9), not screen
recordings. **Rework 27 Nov ~11:20 WIB: VO2 re-recorded (deviation 10
fixed) and new VO4c added (deviation 16's 43s stretch fixed) — see
"Rework — VO2 + VO4c" below.**

## Clip list (verified)

| Clip | Length | Content | Verified by |
|---|---|---|---|
| clip1-hook.mp4 | 18.00s | Ken Burns over the Jira List (f1): KAN-1/2/3, all Unassigned, "3 of 3" | demo.mp4 t=10 frame |
| clip2-project.mp4 | 30.00s | Ken Burns: full ShipCheck project page, then zoom into the verdict + findings (f2): "Not ready to ship — 1.0", 3 without owner | demo.mp4 t=25, t=40 frames |
| clip3-fix.mp4 | 28.00s | Ken Burns: KAN-1 full page, Details close-up (Assignee erje ganteng3), then verdict re-run (f4): 2 without owner | demo.mp4 t=55, t=70 frames |
| clip4a-code.mp4 | 43.67s | Chrome: manifest.yml `rovo:mcp` block + 3 tools + `actionVerb: GET` action definitions, then mcp-resolver.ts, then mcp-handlers.ts (verbatim file contents in local viewer `code-view.html`) | frame-code-rovo.png, verify-code.png |
| clip4b-terminal.mp4 | 38.43s | xterm: `npm test` — 17 tests, 17 passing, 0 failing (trimmed from a 76.43s take; full take kept as clip4b-terminal-full.mp4) | verify-terminal.png, verify-terminal-trim.png |
| clip4c-validator.mp4 | 8.57s | Fresh xterm: `node scripts/validate-manifest.mjs` — 35 checks, ALL CHECKS PASSED | verify-validator.png |
| clip5-panel.mp4 | 22.00s | Ken Burns: KAN-1 full page, then panel close-up (f5): "Ready to ship", owned by erje ganteng3 | demo.mp4 t=175 frame |
| endcard.png | 3s still | "ShipCheck — One checklist, cited sources, no invented answers. Built on Forge for software teams" (no URLs) | demo.mp4 t=190 frame |

## Voiceover (Helio voice, speed 95, conversational, no music)

Full text: `vo-script.md`. Durations measured with ffprobe:
VO1 13.68s, VO2 20.76s (re-recorded 27 Nov, see below), VO3 12.38s,
VO4a 30.91s, VO4b 4.54s, **VO4c 37.73s (new)**, VO5 14.23s
(total ≈ 134.2s). VO4 was split into VO4a (MCP code) and VO4b (tests)
because the MCP section spans two clips. VO5's wording is deliberately
generic ("whether it blocks the release") so it fits the panel whatever
state it is in when recorded — see "Recording order" below.

## Rework — VO2 + VO4c (27 Nov 2026, ~11:20 WIB)

Two defects from the first verified assembly were fixed and the video
re-assembled (assemble.sh now mixes **seven** VO tracks; VO4c starts
0.5s after VO4b ends, offset computed from the measured VO4b duration).
1. **VO2 re-recorded (deviation 10 fixed).** The old line "Every finding
   cites the issue it came from, so you can click through and check it
   yourself" is gone. New line: "Every finding names the issue it came
   from, so you can open that issue and check it yourself." Same voice
   (Helio, speed 95), new file `vo2-project.mp3` (20.76s, 185,022
   bytes); the old render is kept as `vo2-project-old.mp3` (20.93s).
   Wording verified via the render input + file replacement + mix
   (no local whisper model is installed, so no audio transcription was
   run to double-check the spoken words).
2. **VO4c added (deviation 16's 43s stretch fixed).** New 37.73s
   segment `vo4c-validator.mp3` (Helio, speed 95) narrates the
   terminal + validator stretch: the same engine the panels run, the
   full test suite (readiness rules + all three MCP handlers, tested
   offline with no live tenant needed), and the manifest validator
   (thirty-five checks across modules, tools, read-only scopes, all
   passing). Claims grounded in `tests/readiness.test.ts` (engine +
   MCP handlers, fake client) and `scripts/validate-manifest.mjs`
   (35 checks). VO4c runs 125.20–162.93s; the gap to VO5 is now 4.2s.
   Silencedetect (noise -40dB, min 3s) on the re-assembly: longest
   silence is now 16.2s (clip3 tail, pre-existing), then 13.3s (clip4a
   tail), 10.0s (clip2 tail), 5.2s (clip1 tail), 4.9s (VO4c→VO5).
   No silence over ~10s remains except the clip3/clip4a tails, which
   are inherent to the VO/clip length mismatch and were accepted in
   the first assembly. Re-assembly verified: 191.67s, 12,969,109 bytes,
   frames t=10/40/70/162/175/190 re-checked, VO zones -28 to -29 dB.

## Why the Jira clips are a montage (not recordings)

The Jira footage needs a browser signed in to `erjeganteng3.atlassian.net`
(account `erjeganteng3@gmail.com`). No signed-in Chrome profile exists on
this VM, and a generic subagent has no live-browser tools. The Atlassian
API token is for the Forge CLI / REST API, not a web login, and the Google
password for the account is not available here. Direct curl to the tenant
works (302), the local proxy times out for atlassian.net. The signed-in
session lives in the parent's cloud browser — and that browser cannot
record video either. So the four Jira sections were built from the
browser task's 5 print-to-PDF captures of the real pages (deviation 9):
real tenant UI, Ken Burns motion over stills, honestly disclosed.

## Recording order (continuity matters)

Record in this order: clip 1, clip 2, **clip 3 (the fix), then clip 5**.
Clip 5 MUST be recorded after clip 3, because clip 3 assigns KAN-1 an
owner. If clip 5 were recorded before the fix, the video would show the
panel saying "It has no owner" for an issue the viewer just watched get
an owner — a continuity error. Recorded after the fix, the panel shows
KAN-1 with its owner and only flags the open status; VO5's generic
wording fits that. VIDEO-NOTES must record what the panel actually showed.
After clip 3, the demo data shows **2 issues without owner, not 3** — the
Devpost submission text must say so if it quotes the counts.

## Deviations from DEMO.md (all honest, all stated here)

1. **Fixture is 3 issues in version 1.0, not 6 issues in 2.4.0.** DEMO.md's
   fixture (6 issues, version 2.4.0, PROJ-106 not-assessed case) does not
   exist in the live tenant. Real data: KAN-1 "Task 1" (Task, To Do),
   KAN-2 "Task 2" (Story, In Progress), KAN-3 "Subtask 2.1" (Subtask,
   To Do), all with no owner, all open. Verdict: "Not ready to ship —
   1.0", 3 issues / 0 resolved / 3 unresolved / 0 blockers /
   3 without owner / 0 without evidence / 0 not assessed. No blockers,
   no missing-evidence case, no not-assessed case exist to show, and
   none is invented.
2. **Rovo Studio is never shown.** Rovo is not included on the Jira Free
   plan, and this tenant is registered with a gmail.com address (a second
   independent blocker). The MCP bonus section shows the code instead:
   the `rovo:mcp` module in manifest.yml, the three read-only tools
   (get-release-readiness, get-issue-blockers, list-open-blockers), the
   resolver/handler source, `npm test` 17/17, and the manifest validator
   35/35. VO4a says this on camera: the module is declared and
   lint-clean, but a live Rovo call cannot be shown on this free tenant.
3. **Fix-live beat is KAN-1, not a DEMO.md fixture issue.** Assign KAN-1
   to erje ganteng3 live, re-run, without-owner drops 3 → 2. The verdict
   stays NOT READY (KAN-2 and KAN-3 are still unassigned and open) —
   that is the honest point, and VO3 says so.
4. **The issue panel does not appear on its own.** Forge `jira:issuePanel`
   only renders when its button is clicked (docs: "when a configured
   button is clicked"). Clip 5 must show the click: View app actions →
   ShipCheck, then the panel above Activity. This is platform behaviour,
   not a bug, and no code change was made for it.
5. **Validator clip is a separate terminal session.** `node
   scripts/validate-manifest.mjs` completes in ~1.8s in a fresh shell
   (verified twice off-camera), but stalls when run in the same shell
   right after `npm test` in this VM — two recorded takes froze at 3 and
   4 checks, and a live test froze the terminal screen after the test
   run (see check-val12.png). So clip4c was recorded in a fresh xterm:
   same real command, same real output, just a separate session — the
   same clip-per-shot pattern as the Séance video. The validator was
   NOT faked, sped up, or rendered from a screenshot.
6. **Terminal clip is trimmed.** clip4b was 76.43s; 38s of static `tsc`
   build output (frames at 20s and 40s are byte-identical) were cut with
   a jump cut, leaving 38.43s: command echo + npm start, then the test
   results and summary. Nothing was removed from the results. The full
   take is kept as clip4b-terminal-full.mp4.
7. **Code clip uses a local HTML viewer.** Chrome aborts file://
   navigation straight to .yml/.ts (it tries to download instead of
   displaying), so the verbatim file contents are shown in
   `code-view.html` (generated from the real files, no edits, real paths
   and line counts in the sticky headers). The code on screen is the
   real source, not a re-typed copy.
8. **VO4 split in two.** The MCP section spans two clips (code + terminal),
   so the voiceover is VO4a (MCP, over clip4a) and VO4b (tests, over
   clip4b) instead of one VO4.
9. **The four Jira sections are a screenshot montage, NOT screen
   recording.** The cloud browser has no screen-recording capability, so
   the capture task saved the four scenes as 5 print-to-PDF renders
   (letter portrait, real Jira pages) instead of video:
   `~/workspace/.hatch-browser/outputs/browser-task:ea05df6b-04d2-547f-b852-1e47f784c8f4/`
   (f1 List, f2 verdict pre-fix, f3 KAN-1 after assign, f4 verdict
   post-fix, f5 panel post-fix; page 2 of the f2/f4 PDFs is blank).
   The PDFs were converted at 200 dpi (`jira-shots/hi/`), cropped to
   content, and composed into 1920×1080 stills on navy #0a1628
   (`jira-shots/compose_stills.py`), then animated with slow Ken Burns
   zooms (1.00–1.12, `jira-shots/build_kb.sh`): clip1 18s (List),
   clip2 30s (full page 10s + verdict/findings close-up 20s), clip3 28s
   (full page 4s + Details/Assignee close-up 6s + verdict close-up 18s),
   clip5 22s (full page 6s + panel close-up 16s). Every pixel on screen
   is the real tenant UI — nothing is mocked up or re-typed — but the
   motion is a zoom over stills, not a live recording. Do not describe
   these four sections as screen recordings in the Devpost text.
10. **VO2's "click through" line — FIXED 27 Nov ~11:20 WIB.**
    VO2 used to say "Every finding cites the issue it came from, so you
    can click through and check it yourself." The finding rows on the
    project page render as plain text, NOT links: the capture task
    checked the DOM (no link elements) and two clicks on a finding row
    did nothing; the source issue was opened directly via /browse/KAN-1
    instead. The page's own description text also claims "each with a
    link to the source issue", which the rendered page does not deliver.
    The findings DO name the issue key as text, so the line was
    re-recorded as "Every finding names the issue it came from, so you
    can open that issue and check it yourself" (same voice, Helio,
    speed 95; old render kept as `vo2-project-old.mp3`). See
    "Rework — VO2 + VO4c".
11. **Version picker quirk.** On first open the picker shows "No
    options"; option 1.0 only appears after typing "1.0". The selection
    does not survive navigation — 1.0 had to be picked again before the
    second Run in clip 3. The stills show 1.0 already selected, so the
    quirk is invisible in the video; noted here for honesty.
12. **The panel-open click is not shown.** DEMO.md's clip 5 was to show
    View app actions → ShipCheck. The capture task found the panel
    already loaded on page reload (it had been opened once before in
    that session — contrast with the 17:15 verification, where a fresh
    page needed the click), so it closed and reopened the panel to catch
    "Checking readiness…", but no still captures the click itself. The
    video shows the panel open (full page, then close-up). VO5's generic
    wording ("Open an issue, and ShipCheck tells you right there") fits
    what is shown.
13. **Stale panel right after the fix (not visible in the video).** The
    f3 capture (KAN-1 just after assignment) still shows the panel
    saying "It has no owner" — the panel renders state at page load,
    before the assignment. The clip-3 fix beat uses the Details
    close-up (Assignee: erje ganteng3) instead, so the stale text never
    appears on screen; the fresh "Ready to ship" panel only appears
    after reload, in clip 5. No continuity error in the video.
14. **assemble.sh had a real bug — fixed.** The first assembly came out
    188.63s with NO end card: the end card was encoded at 25fps
    (image2 default) while every other proc clip is 30fps, and the
    `-c copy` concat silently dropped the mismatched-rate tail segment.
    Fixed in assemble.sh: `-framerate 30` on the end-card encode, and
    the concat now re-encodes instead of stream-copying. Re-assembly
    is 191.67s with the end card verified at t=190.
15. **Top-crop fix.** The first assembly also clipped the "Not ready to
    ship — 1.0" title at max zoom: assemble.sh crops the top 55px off
    Chrome clips (infobar band), and the verdict-box title sat in that
    band. The region crops were extended upward (verdict regions now
    start at page y 900, including the Run button; panel crop starts at
    y 600) and the zoom focus moved to 0.30; re-verified frames at
    t=40/70/175 show the full titles.
16. **Silent stretches — the 43s stretch is FIXED 27 Nov ~11:20 WIB;
    shorter tails remain.** The voiceover used to be shorter than its
    clips, so the audio went quiet while footage kept moving: clip1 tail
    ~5s (13.5–18.7s), clip2 tail ~9.7s (39.1–48.7s), clip3 tail ~16.2s
    (60.5–76.7s), clip4a tail ~13.3s (107.1–120.4s), and one 43s stretch
    from the end of VO4b (124.7s) through the rest of clip4b and all of
    clip4c to VO5 at 167.2s. The 43s stretch is now covered by the new
    VO4c segment (125.20–162.93s); silencedetect on the re-assembly
    shows the longest silence is 16.2s (clip3 tail), then 13.3s (clip4a
    tail) — both inherent to the VO/clip length mismatch, picture never
    freezes. No rework of those tails was done.

## Production incidents (for the record)

- **Orphaned recorders ate the CPU.** Two ffmpeg x11grab processes from
  the Séance session (clip3-graveyard.mp4, running ~50 min at ~52% CPU
  each) were still alive when this video started. They were killed at
  ~10:50 WIB, along with two orphaned clip4a recorders left by a crashed
  take. They are the likely cause of the earlier flakes: `npm test`
  taking 43–85s across runs (off-camera ~44s), the validator stalls,
  and the frozen terminal screens. After the kill, recordings ran at
  normal speed.
- **pgrep self-match bug.** record-terminal.mjs polled for the validator
  with pattern `validate-manifest`, which matches the polling shell's own
  command line — so it "ran" 150s every time. Fixed in
  record-validator.mjs with the `validate-manifes[t]` trick (the npm
  pattern `npm [t]est` was already correct). record-terminal.mjs still
  carries the buggy validator pattern — fix it before reusing that
  script for the validator.
- **record-code.mjs failed twice before working.** First: puppeteer-core
  not found (the node_modules symlink was never created — the `ln`
  command was killed with its exec session). Second: file:// .yml
  navigation aborted (see deviation 7). Both fixed; the script now has
  try/finally cleanup so a failure stops the recorder.
- **record-validator.mjs was written with CommonJS `require`.** This
  workspace's .mjs files are ESM; converted to `import` (same as
  record-terminal.mjs).

## Assembly

`assemble.sh` (in `~/workspace/codegeist-video/`): crops the top 55px
infobar band off Chrome clips (clip4a + the Jira clips), leaves terminal
clips untouched, concatenates in order
clip1, clip2, clip3, clip4a, clip4b, clip4c, clip5, endcard (3s), then
mixes the seven VO tracks at offsets computed from the measured clip
durations (VO1 at clip1+0.2s, VO2 at clip2+0.5s, VO3 at clip3+0.5s, VO4a
at clip4a+0.5s, VO4b at clip4b+0.5s, **VO4c at VO4b end+0.5s**, VO5 at
clip5+0.5s). It REFUSES to run while any clip is missing (verified exit 1). No audio ducking, no
music — voiceover only. Two fixes landed during this assembly (see
deviation 14): the end card is forced to 30fps (`-framerate 30`), and
the concat re-encodes instead of stream-copying. Jira-clip build
scripts: `jira-shots/compose_stills.py` (PDF → 1920×1080 stills) and
`jira-shots/build_kb.sh` (zoompan segments → 4 clips); source PDFs in
`~/workspace/.hatch-browser/outputs/browser-task:ea05df6b-04d2-547f-b852-1e47f784c8f4/`.

## Remaining (parent)

1. ~~Capture the four Jira clips~~ — DONE as a screenshot montage
   (deviation 9), clips verified in the final file.
2. ~~Run `bash assemble.sh`, verify `~/workspace/codegeist/demo.mp4`~~ —
   DONE: 191.67s, 12,969,109 bytes, under 5:00, verdict/panel/end-card
   frames verified, VO offsets verified. Rework 27 Nov ~11:20 WIB:
   deviation 10 (VO2 click-through line) FIXED by re-recording VO2,
   deviation 16 (43s silent stretch) FIXED by adding VO4c; both
   verified in the re-assembly (silencedetect, volumedetect, frames
   t=10/40/70/162/175/190).
3. Upload to public YouTube, create the GitHub repo, submit on Devpost
   before **23 Dec 2026 03:00 WIB** — Software Teams category + MCP
   bonus (note the Rovo evidence limitation in the submission, and do
   NOT describe the four Jira sections as screen recordings).
