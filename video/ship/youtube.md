# YouTube upload: Fixwatch

## Title (83 chars)
Fixwatch: which release actually has the fix? (Cortensor Hackathon #5 · OpenMinion)

## Description
Fixwatch's agent runs on Cortensor's own network. In this film an OpenMinion agent answers through the Cortensor Portal (oss-20b), and plain code checks the answer before it counts.

OpenMinion keeps an issue open under "awaiting release" until someone accepts its fix from a published package, so a builder can't tell whether the wheel they installed already has it. Fixwatch runs one check per issue on every openminion wheel since the issue was reported (sha256-checked against PyPI, 3 runs per wheel, with an older wheel as the control) and shows that all 53 checkable fixes have already shipped. An OpenMinion agent also writes its own checks: on gpt-4.1-mini it proved 3 of 5 issues, each confirmed by plain code. Two SDK bugs found along the way (openminion#1258, #1259) were confirmed by the maintainer.

Not shown in the film (18 and 19 Dec 2026):
- It works on any PyPI package now: fixwatch scan runs a check on every release, and fixwatch issue has an OpenMinion agent write the check from a GitHub issue. Tried on click, Python-Markdown and marshmallow.
- fixwatch issue now has a reviewer: an OpenMinion subagent that can only veto a check that tests a different bug from the reported one. On gpt-4.1-mini it vetoed 6 of 6 wrong scripts in a small test; the README has the full numbers.
- fixwatch triage: one OpenMinion agent hands its evidence to a second one with typed output, decides if an issue can close, and stores the answer in memory. Plain code checks every field. On gpt-4.1-mini it ran on #384, #474 and #478, and all three stay open because their checklists are not finished.
- openminion#1284: file.search skips files over 200,000 bytes and reports no match. Confirmed by the maintainer, with a tested fix proposal posted: https://github.com/openminion/openminion/issues/1284

Live dashboard: https://dakshhhhh-ops.github.io/fixwatch/
Code: https://github.com/Dakshhhhh-ops/fixwatch
Submission PR (Cortensor Hackathon #5): https://github.com/cortensor/community-projects/pull/210
Upstream note for the maintainer: https://github.com/openminion/openminion/issues/1217

Built for Cortensor Hackathon #5 on DoraHacks with the Cortensor Portal (oss-20b), the OpenMinion SDK, local Ollama (qwen3:8b), OpenAI gpt-4.1-mini for the hosted extractor run, GitHub Actions and uv.

0:00 68 issues awaiting release: which fixes are already in the package you installed?
0:21 Fixwatch: one check per issue, three runs on every wheel since the report, a control
0:47 All 53 checkable fixes already shipped
1:00 The agent runs on the Cortensor Portal, and plain code checks its answer
1:28 FIXED is not closure: the checklist map
1:49 The SDK itself: 37 probes
2:06 Under the hood, and which model did which job
2:30 Recap
2:41 Run on Cortensor, and what is still open

## Settings
- Chapters: the 13 s cold open shares the first chapter on purpose. YouTube turns chapters off if any one is under 10 s.
- File to upload: `final_line.mp4` (1080p, 3:03). `final_line_720p.mp4` is the small copy.
- Audience: Not made for kids
- Visibility: Public or Unlisted (DoraHacks needs it viewable without special permissions; check it logged out)
- Subtitles: upload `film.srt` (English). The captions are not burned into the video.
- Tags: fixwatch, openminion, cortensor, hackathon, python, release verification, ollama, agents
- After a few minutes: Content > Restrictions should say None. The music and every effect are composed in code, so there is nothing for Content ID to match.
