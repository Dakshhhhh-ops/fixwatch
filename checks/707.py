"""#707 cli: `/model setup` asks for a connection number without showing the provider list.

Bug signal: _prompt_setup_selection prints the preset menu via console.print and passes the overlay
prompt only "Connection number or id: ", so the prompt the Focus overlay shows has no provider list.
Fixed: the overlay prompt string itself carries every numbered preset (also on re-prompt).
Source: written from issue text. Fake runtime presets and a recording overlay; real prompt code.
"""
import sys
import traceback


def _crash(t, v, tb):  # crash = could not run (exit 3), never a false BUG
    traceback.print_exception(t, v, tb)
    sys.stdout.flush()
    sys.stderr.flush()
    import os as _os
    _os._exit(3)


sys.excepthook = _crash

import asyncio
import io
from types import SimpleNamespace as NS

from rich.console import Console

from openminion.cli.interactive.terminal.shell.model_setup import _prompt_setup_selection

presets = [
    NS(preset_id="alpha", display_label="Alpha Cloud", api_format_label="OpenAI-compatible",
       recommended_models=("a-1",), requires_base_url=False),
    NS(preset_id="beta", display_label="Beta Local", api_format_label="Ollama",
       recommended_models=("b-1",), requires_base_url=False),
]


class RecordingOverlay:
    def __init__(self, answers):
        self.answers = list(answers)
        self.prompts = []

    async def present_prompt_async(self, prompt, *args, **kwargs):
        self.prompts.append(str(prompt))
        return self.answers.pop(0) if self.answers else ""


overlay = RecordingOverlay(["nope", ""])  # bad entry, then cancel
asyncio.run(_prompt_setup_selection(
    runtime=NS(model_setup_presets=lambda: presets),
    console=Console(file=io.StringIO(), force_terminal=False),
    overlay=overlay,
))
number_prompts = [p for p in overlay.prompts if "Connection number or id" in p]
if len(number_prompts) < 2:
    print(f"unexpected prompts: {overlay.prompts!r}")
    sys.exit(2)


def has_menu(p):
    return all(f"{i}." in p and s.display_label in p for i, s in enumerate(presets, start=1))


if not all(has_menu(p) for p in number_prompts):
    print(f"BUG: overlay prompt lacks the provider list: {number_prompts[0]!r}")
    sys.exit(1)
print(f"FIXED: overlay prompt carries the menu ({len(number_prompts)} prompts incl. re-prompt)")
sys.exit(0)
