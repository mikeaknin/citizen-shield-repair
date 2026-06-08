#!/usr/bin/env python3
"""Convert daily_script.txt to voiceover.mp3 via ElevenLabs."""

import os
from pathlib import Path

import requests
from dotenv import load_dotenv

SCRIPT_DIR = Path(__file__).resolve().parent
SCRIPT_FILE = SCRIPT_DIR / "daily_script.txt"
OUTPUT_FILE = SCRIPT_DIR / "voiceover.mp3"

ELEVENLABS_URL = "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"


def main() -> None:
    load_dotenv(SCRIPT_DIR / ".env")

    api_key = os.getenv("ELEVENLABS_API_KEY", "").strip()
    voice_id = os.getenv("ELEVENLABS_VOICE_ID", "").strip()
    if not api_key or not voice_id:
        raise SystemExit("Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in .env")

    if not SCRIPT_FILE.exists():
        raise SystemExit(f"Missing {SCRIPT_FILE}. Run create_script.py first.")

    text = SCRIPT_FILE.read_text(encoding="utf-8").strip()
    if not text:
        raise SystemExit(f"{SCRIPT_FILE} is empty.")

    url = ELEVENLABS_URL.format(voice_id=voice_id)
    response = requests.post(
        url,
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        json={
            "text": text,
            "model_id": "eleven_multilingual_v2",
            "voice_settings": {
                "stability": 0.45,
                "similarity_boost": 0.8,
                "style": 0.2,
                "use_speaker_boost": True,
            },
        },
        timeout=120,
    )
    response.raise_for_status()

    OUTPUT_FILE.write_bytes(response.content)
    print(f"Saved voiceover to {OUTPUT_FILE}")


if __name__ == "__main__":
    main()