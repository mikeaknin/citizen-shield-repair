#!/usr/bin/env python3
"""Generate a 30-second TikTok script for Citizen Shield using an LLM."""

import os
from pathlib import Path

from dotenv import load_dotenv
from openai import OpenAI

SCRIPT_DIR = Path(__file__).resolve().parent
OUTPUT_FILE = SCRIPT_DIR / "daily_script.txt"

FALLBACK_SCRIPT = """Pulled over? Citizen Shield starts protecting you instantly.
It works even when cell service is weak or gone — and it's completely free.
Citizen Shield records the stop, analyzes what happened, and builds a clean exported report.
If you ever need a lawyer, you're not paying them to guess what went down.
You hand them the exact facts — better use of their time, less money out of your pocket.
Download Citizen Shield before your next traffic stop."""

SYSTEM_PROMPT = """You write short, punchy TikTok voiceover scripts for Citizen Shield.
Citizen Shield is a mobile app that gives people instant legal protection during traffic stops.
It records encounters, analyzes the facts, and exports a clean incident report.
Keep scripts conversational, urgent, and empowering. No legal advice disclaimers in the script."""

USER_PROMPT = """Write a 30-second TikTok voiceover script (~80-95 words) for Citizen Shield.

Must highlight:
1. Instant legal protection during traffic stops
2. Works in low or no cell service areas
3. Completely free — no subscription fee
4. Records the stop, analyzes the facts, and gives you a clean exported report
5. If you do need a lawyer, you get much better use of their time and save money because you hand them the exact facts of the encounter — not paying them to figure out what happened

End with a clear call to action to download Citizen Shield.
Return only the spoken script text, no stage directions or hashtags."""


def generate_script() -> str:
    load_dotenv(SCRIPT_DIR / ".env")
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        print("OPENAI_API_KEY not set — using fallback script.")
        return FALLBACK_SCRIPT

    client = OpenAI(api_key=api_key)
    response = client.chat.completions.create(
        model="gpt-4o",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": USER_PROMPT},
        ],
        temperature=0.8,
        max_tokens=350,
    )
    script = response.choices[0].message.content.strip()
    if not script:
        return FALLBACK_SCRIPT
    return script


def main() -> None:
    script = generate_script()
    OUTPUT_FILE.write_text(script + "\n", encoding="utf-8")
    print(f"Saved script to {OUTPUT_FILE}")
    print(script)


if __name__ == "__main__":
    main()