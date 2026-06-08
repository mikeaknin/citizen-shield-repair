#!/usr/bin/env python3
"""Run the full Citizen Shield marketing video pipeline."""

import subprocess
import sys
from pathlib import Path

STEPS = [
    "create_script.py",
    "create_audio.py",
    "make_video.py",
    "post_video.py",
]


def main() -> None:
    script_dir = Path(__file__).resolve().parent
    for step in STEPS:
        script = script_dir / step
        print(f"\n=== Running {step} ===")
        subprocess.run([sys.executable, str(script)], check=True)
    print("\nPipeline complete.")


if __name__ == "__main__":
    main()