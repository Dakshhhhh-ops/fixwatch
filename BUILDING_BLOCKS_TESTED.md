# Building blocks tested

OpenMinion 0.1.27 (PyPI), Python 3.12 via uv, Windows 11, provider: local Ollama `qwen3:8b` (RTX 4050, 6 GB). No Portal key, so the Cortensor Portal was not tested.

Each finding links an existing upstream issue where one exists; nothing below was re-filed.

| Block | How Fixwatch uses it | Worked | Rough edges hit (with evidence) |
|---|---|---|---|
| Agent execution | `Agent(...).run()` per issue, with a session id per issue | yes | See provider timeout below. |
| Structured output | `output_type=CheckScript` (pydantic) | yes, once the JSON shape is spelled out in `instructions` | With `instructions="Return JSON with string fields decision and reason."` and `output_type=R`, the reply was `'openminion: I am ready t...with the demonstration.'` and `AgentOutputValidationError` was raised. Two known issues in one reply: the schema is not shown to the model (#853) and the `openminion: ` text prefix (#1022). Spelling out the literal JSON shape in the instructions fixed it: valid output, 3 LLM calls, 5,966 input tokens, 17.2 s. |
| Tools | `try_check` as `@tool(dangerous=True)` | | |
| Permissions / approvals | `approval_callback(tool_name, args, approval_id)`; approved script hashes are stored, so re-runs don't ask again | | |
| Providers | `openminion setup --provider ollama --model qwen3:8b --no-chat` | setup yes | First extractor run ended with `ProviderError` code `TIMEOUT`. `OllamaProviderConfig.timeout_seconds` defaults to 60 s (`openminion/base/config/providers.py`), which is too short for a tool-using turn on a local 8B model. Known: #898. Workaround: `provider_config_overrides.timeout_seconds: 600` in agents.json. With that set and `forced_tools=["try_check"]`, the run still ended with `TIMEOUT` after 4 min 39 s (18:47:46 to 18:52:25). That matches `brain_turn_timeout_seconds: 300` in the generated agents.json, which `Agent.run(timeout_seconds=900)` does not extend. Known: #770. Workaround: set `brain_turn_timeout_seconds` in the config. |
| Memory | | not used | There is no public Python write path (#1166), so verdict history lives in `results/<source>/<issue>.json` instead of OpenMinion memory. |
