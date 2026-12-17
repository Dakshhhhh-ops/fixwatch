# Video rules: Cortensor Hackathon #5 (DoraHacks 2418)

Source of every quote: https://docs.cortensor.network/community-and-ecosystem/hackathon/hackathon-5 (raw markdown at
`hackathon-5.md`, saved verbatim on 17 Dec 2026). DoraHacks pages (https://dorahacks.io/hackathon/2418/detail) refuse
automated fetches, so DoraHacks-only rules could not be read; check the BUIDL form by hand when submitting.

Deadline: "Submission deadline: December 18, 2026" (Pacific Time); DoraHacks shows 07:59 UTC on 19 Dec = **13:29 IST, 19 Dec 2026**.

## Rules that touch the video

| # | Rule (verbatim) | Where | Class | What the film does |
|---|---|---|---|---|
| 1 | "Share a demo. Include a **1–5 minute video** showing the agent running and its result." | How to Participate, step 5 | **Hard** (stricter reading: a length outside 1:00–5:00 could fail the checklist) | Target 2:45–3:00, never above 5:00 |
| 2 | "shows a real model-backed run in a short demo" | Objective | **Hard** (an objective every submission must meet) | S06: the extractor on local Ollama `qwen3:8b`, from the recorded run; S07: the summarize agent's ACCEPTED run on the same model. Both labelled as recorded runs |
| 3 | "One working example and a 1–5 minute demo video." | Submission Checklist | **Hard** | One example (#384) is carried from the dashboard to the extractor's refusal |
| 4 | "A submission needs a functioning, reproducible agent. AI-assisted development is allowed, but participants should be able to explain and demonstrate what they built." | Evaluation | Soft for the video (no format stated), hard for the entry | Optional founder line to camera (SHOT_PLAN.md); the film shows real runs only, no mockups |
| 5 | "Reproducibility and demo quality: 20%" | Evaluation | Soft (scored) | Real captures, provenance labels, CI run page, legible zooms, mastered audio |
| 6 | "identifies the OpenMinion building blocks tested, including any bugs or rough edges found" | Objective | Hard for the entry, soft for the film | S09 shows BLOCKS_MATRIX.md with the 3 always-failing probes |
| 7 | "If you use Portal or Gemma4, show the integration ... Participants without access will not be penalized." | Portal and Gemma4 | Soft | Portal was not used; S12 says so ("Not done yet: a Portal run") |
| 8 | "keep secrets and private data out of public submissions" | Terms & Notes | **Hard** | No tokens, no local user paths (`~` form only, as in the traces), no email addresses on screen; blur anything else |
| 9 | "Use properly licensed code and data, disclose external dependencies" | Terms & Notes | **Hard** | Music and SFX composed in code or CC0; every outside asset in `video/LICENSES.md` / `audio/LICENSES.csv` |
| 10 | "Share security-sensitive findings privately with the hackathon team." | Submission Checklist | **Hard** | None of the shown findings is security-sensitive |

Not stated anywhere in the #5 rules (so no restriction applies): video host, resolution, language, captions, TTS or AI
voice, speed-ups, music. Platform default for DoraHacks is only that the link be "viewable without special
permissions" (skill notes, rules-and-length.md). Upload to YouTube as **public or unlisted**, "Not made for kids",
and check the link from a logged-out browser.

## User's standing rules that also bind this film
- No credits or attribution to AI tools anywhere, and no "made with" line. No humour, memes or emoji.
- Every number comes from a repo file or the live site at render time (see the number-source column in storyboard.md).
- 1080p master, -14 LUFS, true peak <= -1.5 dBTP; a 720p copy under 30 MB.

## Length decision
- The event states a length: **1–5 minutes**. Treated as **hard** at both ends (stricter reading of rule 1).
- **Target 2:45–3:00.** Hard limit **5:00**; floor 1:00. Narration is 351 spoken words (about 2:55–3:05 with pauses
  at 135–145 wpm). If the measured voice timeline runs past 3:05, the first cut is line s12a (it moves to an
  on-screen line in S12), then s10a shortens; arch3d keeps its 15 s floor.
- This is inside the event's limit, so nothing runs past a soft limit and no front-loading exception is needed. All
  essentials (product working, the real model run, the proof numbers) still land before 2:00.

## Voice
No TTS or voice rule in the #5 text, so the local Chatterbox narrator is allowed. Because rule 4 asks that builders
"explain and demonstrate what they built", one optional to-camera line by Daksh is planned (SHOT_PLAN.md).
