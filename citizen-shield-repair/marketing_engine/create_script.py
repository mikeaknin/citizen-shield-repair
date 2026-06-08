#!/usr/bin/env python3
"""Generate a 30-second TikTok script for Citizen Shield using an LLM."""

import os
from pathlib import Path

from dotenv import load_dotenv
from openai import OpenAI

SCRIPT_DIR = Path(__file__).resolve().parent
OUTPUT_FILE = SCRIPT_DIR / "daily_script.txt"

FALLBACK_SCRIPT = """Pulled over? Don't panic — Citizen Shield has your back.
Get instant legal protection the moment a traffic stop starts.
It works even when cell service is weak or gone.
No subscription. No monthly fee. Just your rights, right when you need them.
Download Citizen Shield and know your rights before you need them."""

SYSTEM_PROMPT = """You write short, punchy TikTok voiceover scripts for Citizen Shield.
Citizen Shield is a mobile app that gives people instant legal protection during traffic stops.
Keep scripts conversational, urgent, and empowering. No legal advice disclaimers in the script."""

USER_PROMPT = """Write a 30-second TikTok voiceover script (~70-80 words) for Citizen Shield.

Must highlight:
1. Instant legal protection during traffic stops
2. Works in low or no cell service areas
3. Completely free — no subscription fee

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
        max_tokens=300,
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