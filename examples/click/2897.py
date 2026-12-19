"""click#2897: a flag declared with type=click.BOOL stays False when it is passed."""
import sys

import click
from click.testing import CliRunner

seen = {}


@click.command()
@click.option("-v", "--version", type=click.BOOL, default=False, is_flag=True)
def main(version):
    seen["version"] = version


CliRunner().invoke(main, ["--version"])
if seen.get("version") is not True:
    print(f"BUG: --version was passed, but the command got {seen.get('version')}")
    sys.exit(1)
print("FIXED: the command got True")
