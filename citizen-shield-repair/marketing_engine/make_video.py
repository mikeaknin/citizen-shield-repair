#!/usr/bin/env python3
"""Combine stock background, voiceover, and captions into ready_to_post.mp4."""

import json
import re
import subprocess
import tempfile
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
BACKGROUND = SCRIPT_DIR / "assets" / "background.mp4"
VOICEOVER = SCRIPT_DIR / "voiceover.mp3"
SCRIPT_FILE = SCRIPT_DIR / "daily_script.txt"
OUTPUT_FILE = SCRIPT_DIR / "ready_to_post.mp4"

WIDTH = 1080
HEIGHT = 1920
FONT_SIZE = 52


def run(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True)


def probe_duration(path: Path) -> float:
    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "json",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    data = json.loads(result.stdout)
    return float(data["format"]["duration"])


def chunk_captions(text: str, words_per_chunk: int = 6) -> list[str]:
    words = re.findall(r"\S+", text)
    return [" ".join(words[i : i + words_per_chunk]) for i in range(0, len(words), words_per_chunk)]


def build_srt(script_text: str, total_duration: float) -> str:
    chunks = chunk_captions(script_text)
    if not chunks:
        raise ValueError("Script has no caption chunks.")

    slot = total_duration / len(chunks)
    lines: list[str] = []
    for index, chunk in enumerate(chunks):
        start = index * slot
        end = min(total_duration, (index + 1) * slot - 0.05)
        lines.append(str(index + 1))
        lines.append(f"{format_ts(start)} --> {format_ts(end)}")
        lines.append(chunk)
        lines.append("")
    return "\n".join(lines)


def format_ts(seconds: float) -> str:
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int(round((seconds - int(seconds)) * 1000))
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"


def ensure_background(duration: float) -> None:
    if BACKGROUND.exists():
        return

    BACKGROUND.parent.mkdir(parents=True, exist_ok=True)
    run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "lavfi",
            "-i",
            f"color=c=0x111827:s={WIDTH}x{HEIGHT}:d={max(duration, 30):.2f}",
            "-vf",
            (
                f"drawtext=text='Citizen Shield':fontcolor=white:fontsize=64:"
                f"x=(w-text_w)/2:y=(h-text_h)/2"
            ),
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            str(BACKGROUND),
        ]
    )


def main() -> None:
    if not VOICEOVER.exists():
        raise SystemExit(f"Missing {VOICEOVER}. Run create_audio.py first.")
    if not SCRIPT_FILE.exists():
        raise SystemExit(f"Missing {SCRIPT_FILE}. Run create_script.py first.")

    script_text = SCRIPT_FILE.read_text(encoding="utf-8").strip()
    audio_duration = probe_duration(VOICEOVER)
    ensure_background(audio_duration)

    with tempfile.TemporaryDirectory() as tmp:
        srt_path = Path(tmp) / "captions.srt"
        srt_path.write_text(build_srt(script_text, audio_duration), encoding="utf-8")

        escaped_srt = str(srt_path).replace(":", r"\:").replace("'", r"\'")
        subtitle_filter = (
            f"scale={WIDTH}:{HEIGHT}:force_original_aspect_ratio=increase,"
            f"crop={WIDTH}:{HEIGHT},"
            f"subtitles='{escaped_srt}':"
            f"force_style='Alignment=10,Fontsize={FONT_SIZE},"
            f"PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,"
            f"BorderStyle=1,Outline=2,Shadow=1,MarginV=80'"
        )

        run(
            [
                "ffmpeg",
                "-y",
                "-stream_loop",
                "-1",
                "-i",
                str(BACKGROUND),
                "-i",
                str(VOICEOVER),
                "-t",
                f"{audio_duration:.2f}",
                "-vf",
                subtitle_filter,
                "-map",
                "0:v:0",
                "-map",
                "1:a:0",
                "-c:v",
                "libx264",
                "-preset",
                "fast",
                "-crf",
                "23",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-shortest",
                str(OUTPUT_FILE),
            ]
        )

    print(f"Saved video to {OUTPUT_FILE}")


if __name__ == "__main__":
    main()