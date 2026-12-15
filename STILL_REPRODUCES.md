# Still reproduces on 0.1.27 and dev HEAD: why

Checked 15 Dec 2026. Read-only: `gh` reads of issues, PRs, commits and file contents, plus the local fixwatch venvs.

Common facts:
- dev HEAD is `9240d6d7673e79846eb6714c0e7451fc4306984f` (committed 2026-12-15T10:41Z). The dev venv's `openminion-0.1.27.dist-info/direct_url.json` records `commit_id` with that same sha, so the dev install is current. Category (c) does not apply to any issue below.
- Tag `v0.1.27` (published 2026-12-15T09:26Z) points at commit `0bdf9fc8768e578a6b8394cae791bd13e4bdc7f9`. Every fix merge listed below is an ancestor of both that tag and dev HEAD (`compare/<merge>...<ref>` gives `ahead`).
- The 0.1.27 sdist (`pip download --no-binary`) has no `examples/` and no `docs/`. The wheel has neither. Changes made only there can never show up in an installed package.

---

## #1133 Cortensor default session_id=1 makes the doctor probe pass on an unconfigured config

**Tracker claim.** The maintainer (wireindevice, 2026-12-14) chose to keep the current runtime behaviour: "Retain current behavior for both default and explicit session `1`". The warning patch was rejected. Only a docs change was accepted. Then: "#1156 merged ... into dev as `9d06c026` ... changes no runtime behavior, session defaults, warning policy". The issue stays open "awaiting published documentation acceptance".

**Fix PR.** #1156 "docs(cortensor): document session id resolution and doctor check scope". Base `dev`, merged 2026-12-14T12:33Z, merge `9d06c02676dce8f4510946ecdf34e1f36371afec`. Files: `CHANGELOG.md` and `docs/getting-started.md` only.

**Category: (b), plus (e) the runtime behaviour is now intended.**
- The wheel can never change here. `base/config/providers.py:109` `session_id: int = 1` is still there on dev and is meant to stay.
- `checks/1133.py` reports FIXED only if `probe_provider_session` returns fail or warn. The maintainer explicitly rejected that change, so the check will report BUG forever.
- The docs fix has shipped in the release source. `docs/getting-started.md` lines 315-321 at `v0.1.27` say "...a default `1` and an explicit `1` pass alike. The check does not establish that a session exists, belongs to you, or is reachable."

**Check needs fixing: yes.** Point the check at the docs instead of runtime. Fetch `docs/getting-started.md` at the release tag (`gh api repos/OpenMinion/openminion/contents/docs/getting-started.md?ref=v<ver>`). Report FIXED when the file contains both the "defaults to `1`" explanation and "does not establish that a session exists". Or mark the issue as not checkable from the wheel. Do not keep checking runtime.

**Finding (maintainer-facing):** The #1156 doc text is in the `v0.1.27` tag (`docs/getting-started.md` L315-321), but docs are not in the wheel or sdist. Doctor still reports `ok` for the default session 1, which this issue now treats as intended.

---

## #478 Freshness guard requires no live evidence for news/finance/regulation/shopping/sports

**Tracker claim.** The maintainer took ownership of the original defect: a stale `memory_refs` entry satisfies `require_live_data` for any domain that has no canonical tool. Comments 2026-10-29 and 2026-11-04 call it "maintainer investigation", with "No new runtime fix is claimed". On 2026-11-08 a separate defect "A" was split off: `_security_events_from_tool_results` recorded ordinary tool failures as `policy_denied`. Only A was approved ("B ... and the broader relevance/evidence framework remain unchanged and unapproved"). On 2026-11-19: "Delivered to dev via #796 ... Keeping this issue OPEN awaiting release". The acceptance criteria listed in that comment cover only the security-event projection.

**Fix PR.** #796 "fix(brain): record a security event only for a real policy decision". Base `dev`, merged 2026-11-19T13:38Z, merge `99a9a699e53f75dee24d1473e88522413acc7db4`. Files: `CHANGELOG.md`, `src/openminion/services/brain/post_execution/postprocess_metadata.py`, and three test files. No PR touches `modules/brain/runtime/verification/policy.py`.

**Category: (d) for the bug in the title, (e) for the label.**
- The freshness-guard fix was never merged. On dev, `modules/brain/runtime/verification/policy.py:215-226` `_has_freshness_domain_evidence` still returns `True` for any domain without a canonical tool (L221-222). `checks/478.py` is therefore right to report BUG.
- `status:awaiting-release` was applied for #796, which fixes a different defect found in the same thread. That fix is in the wheel: `postprocess_metadata.py:193-197` reads `blocked_kind`/`denial_source` in the dev venv, and the 0.1.27 venv has the same code.

**Check needs fixing: no.** It tracks the title bug correctly. If fixwatch also wants to check what the label refers to, add a second check for #796. Feed `_security_events_from_tool_results` a `NOT_FOUND` tool result. Expect no `policy_denied` event (FIXED), against one `policy_denied`/`policy` event (BUG).

**Finding (maintainer-facing):** `status:awaiting-release` here tracks #796 (the security-event projection). The freshness-guard gap in the title is unchanged on dev `9240d6d` (`verification/policy.py:221-222`), and no PR addresses it.

---

## #526 delegation.py --mode handoff always ends at a policy confirmation

**Tracker claim.** The maintainer (first comment) says the confirmation "preserves the intended #284/#367 policy contract. It is not evidence that a handoff should be classified read-only". Risk metadata on `Handoff` is "a separate API proposal". The approved scope is option 1: change the example and the SDK README. Two PRs followed:
- #656 delivered option 1.
- Published-acceptance testing on 0.1.20 found that the deny output was misleading. #728 fixed that. The maintainer then wrote "Keeping #526 OPEN awaiting release ... verify the real denied-result output has no pause/waiting-thread guidance".

**Fix PRs.**
- #656 "docs(sdk): show the handoff approval pause in the delegation example". Base `dev`, merged 2026-11-06T05:41Z, merge `dc814e35f453d11817746f666b4311cee0df25ae`. Files: `CHANGELOG.md`, `examples/sdk/README.md`, `examples/sdk/delegation.py`, `tests/examples/test_delegation_example.py`.
- #728 "fix(examples): report handoff denial accurately". Base `dev`, merged 2026-11-13T08:02Z, merge `9482b900f105f960a1c7053108b6cce3297997cd`. Files: `CHANGELOG.md`, `examples/sdk/delegation.py`, `tests/examples/test_delegation_example.py`.
- Later, #879 "fix(brain): scope repair tools and keep denials out of approval replay" (base `dev`, merged 2026-11-26T12:07Z) included commit `6753cf5df4`. That commit removed #728's `approval == "deny"` branch from `_print_handoff`, presumably because the runtime now marks denials differently (not verified). At `v0.1.27` and dev, `examples/sdk/delegation.py:76-77` branches only on `respond_kind != "policy_confirmation_prompt"`.

**Category: (b), plus (e) the check tests intended behaviour.**
- Every #526 fix lives in `examples/`, `CHANGELOG.md` and `tests/`. None of that is in the wheel or the sdist.
- `checks/526.py` reports BUG when the policy returns `REQUIRE_CONFIRM` for `transfer_to_researcher`, and FIXED only if `Handoff` gains `min_scope`/`idempotent` or the policy allows the call. The maintainer ruled both out of scope. So the check cannot flip on any release, and the label is misleading for anyone checking the wheel.

**Check needs fixing: yes.** Replace the policy-decision probe with the actual acceptance point: deny output has no pause or waiting-thread guidance, and the target does not run. That needs `examples/sdk/delegation.py` from the release tag, run against the installed wheel with a scripted provider and `--approval deny`. Report BUG if the output contains "paused: the policy asks the operator". Report FIXED if it does not and the researcher ran 0 times. If that harness is too heavy, mark #526 as not checkable from the wheel.

**Finding (maintainer-facing):** The #656/#728 fixes are only in `examples/` (not shipped in the wheel or sdist), and #728's deny branch was later removed by `6753cf5df4` (#879). Whether the released example's deny output is correct depends on #879's runtime change. A wheel-only probe cannot confirm it.

---

## #678 destructive-action approval gate is unwired dead code and hardcodes a vendor model

**Tracker claim.** The maintainer refused removal and refused wiring the gate: "do not remove the import surface on the strength of in-tree reference absence alone ... does not authorize a replacement approval mechanism or model-routing change". They also corrected the issue's premise: `model_name` is only verdict metadata and is not passed to `client.call()`.
- #690 delivered a docs-only correction.
- Acceptance testing on 0.1.20 found the `criteria/*.md` resources missing from the wheel and sdist. #723 fixed that.
- The issue stays open "awaiting official published-package acceptance" of the resource packaging. Contributor acceptance reports exist for 0.1.21 (16 installed controls passed, recorded by the maintainer 2026-11-14) and 0.1.24.

**Fix PRs.**
- #690 "docs(brain): note the absence of in-tree approval-gate callers". Base `dev`, merged 2026-11-09T07:58Z, merge `4a578267f19136a6884a4d0f43b129a3e6b5ca29`. Files: `CHANGELOG.md`, `docs/runtime-surfaces.md`, `src/openminion/modules/brain/runtime/approval/__init__.py`, `.../approval/gate.py`.
- #723 "fix(packaging): ship the approval criteria resources". Base `dev`, merged 2026-11-11T10:42Z, merge `060ec95d5690f81e7263c6b3d5d1c36a398d0b75`. Files: `CHANGELOG.md`, `pyproject.toml`. At `v0.1.27`, `pyproject.toml:215-221` has `"openminion.modules.brain.runtime.approval" = ["criteria/*.md"]`.

**Category: (a). The fixes are in the wheel, but the check tests a fix the maintainer rejected.**
- `checks/678.py` reports BUG while `ActionApprovalConfig().model_name` contains "claude" (still `gate.py:18` `"claude-haiku-3.5"`, intentionally kept) or there are no production callers (intentionally none). Both are retained by maintainer decision, so the check cannot flip.
- The fixes that were actually accepted are visible in the installed package. Local probes:

| venv | `__doc__` contains "no in-tree production caller" | `default_criteria_registry()` |
|---|---|---|
| 0.1.20 | True | `FileNotFoundError` for `criteria/git_reset_hard.md` (BUG) |
| 0.1.27 | True | 4 keys: `git/branch_force_delete`, `git/reset_hard`, `git/stash_clear`, `git/stash_drop` (FIXED) |
| dev | True | same 4 keys (FIXED) |

**Check needs fixing: yes.** Exact change to `checks/678.py`:
- Remove the `hardcoded` and `callers` conditions, which test outcomes the maintainer declined.
- Keep the "package removed → FIXED" branch.
- BUG (exit 1) if the package `__doc__` lacks "no in-tree production caller", or if `approval.default_criteria_registry()` raises (catch `FileNotFoundError`/`OSError`), or if it returns fewer than these 4 keys: `("git","reset_hard")`, `("git","branch_force_delete")`, `("git","stash_clear")`, `("git","stash_drop")`.
- Otherwise FIXED (exit 0).
- Optionally also check that the 4 files exist under `Path(approval.__file__).parent / "criteria"`.

This flips at the first release containing `060ec95d`. The tracker says that is 0.1.21. 0.1.20 is confirmed BUG above.

**Finding (maintainer-facing):** On 0.1.27 and dev `9240d6d`, the installed package has the #690 docstring qualifier and all 4 #723 criteria resources, and `default_criteria_registry()` loads 4 keys. What #678 now waits on (published-package acceptance) can be shown from the wheel.
