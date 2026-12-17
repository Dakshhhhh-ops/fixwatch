# YouTube upload: Fixwatch

## Title (85 chars)
Fixwatch: which "awaiting release" fixes already shipped (Cortensor Hackathon #5 · OpenMinion)

## Description
OpenMinion keeps an issue open under "awaiting release" until someone accepts its fix from a published package, so a builder can't tell whether the wheel they installed already has it. Fixwatch runs one check per issue on every released openminion wheel (sha256-checked against PyPI, 3 runs per wheel, with an older wheel as the control) and shows that all 53 checkable fixes have already shipped. An OpenMinion agent also writes its own checks: on gpt-4.1-mini it proved 3 of 5 issues, each confirmed by plain code. Two SDK bugs found along the way (openminion#1258, #1259) were confirmed by the maintainer.

Live dashboard: https://dakshhhhh-ops.github.io/fixwatch/
Code: https://github.com/Dakshhhhh-ops/fixwatch
Submission PR (Cortensor Hackathon #5): https://github.com/cortensor/community-projects/pull/210
Upstream note for the maintainer: https://github.com/openminion/openminion/issues/1217

Built for Cortensor Hackathon #5 on DoraHacks with the OpenMinion SDK, local Ollama (qwen3:8b), OpenAI gpt-4.1-mini for the hosted extractor run, GitHub Actions and uv.

0:00 Which fixes are already in the package you installed?
0:13 One check per issue, every wheel, a control
0:34 All 53 already shipped
0:47 Where a model fits: the recorded ask run
1:15 FIXED is not closure: the checklist map
1:36 The SDK itself: 36 probes
1:53 Under the hood, and which model did which job
2:17 Recap
2:28 Not done yet

## Settings
- Audience: Not made for kids
- Visibility: Public or Unlisted (DoraHacks needs it viewable without special permissions; check it logged out)
- Subtitles: upload `film.srt` (English). The captions are not burned into the video.
- Tags: fixwatch, openminion, cortensor, hackathon, python, release verification, ollama, agents
- After a few minutes: Content > Restrictions should say None. The music and every effect are composed in code, so there is nothing for Content ID to match.
