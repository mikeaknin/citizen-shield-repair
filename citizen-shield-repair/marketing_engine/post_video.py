#!/usr/bin/env python3
"""Upload ready_to_post.mp4 to TikTok via the Content Posting API."""

import os
import time
from pathlib import Path

import requests
from dotenv import load_dotenv

SCRIPT_DIR = Path(__file__).resolve().parent
VIDEO_FILE = SCRIPT_DIR / "ready_to_post.mp4"
SCRIPT_FILE = SCRIPT_DIR / "daily_script.txt"

CREATOR_INFO_URL = "https://open.tiktokapis.com/v2/post/publish/creator_info/query/"
INIT_URL = "https://open.tiktokapis.com/v2/post/publish/video/init/"
STATUS_URL = "https://open.tiktokapis.com/v2/post/publish/status/fetch/"

HASHTAGS = "#CitizenShield #KnowYourRights"


def auth_headers(token: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json; charset=UTF-8",
    }


def build_caption() -> str:
    hook = ""
    if SCRIPT_FILE.exists():
        first_line = SCRIPT_FILE.read_text(encoding="utf-8").strip().splitlines()
        if first_line:
            hook = first_line[0][:80]
    if hook:
        return f"{hook} {HASHTAGS}"
    return f"Citizen Shield — know your rights during traffic stops. {HASHTAGS}"


def query_creator_info(token: str) -> dict:
    response = requests.post(CREATOR_INFO_URL, headers=auth_headers(token), json={}, timeout=30)
    response.raise_for_status()
    payload = response.json()
    if payload.get("error", {}).get("code") != "ok":
        raise RuntimeError(f"Creator info failed: {payload}")
    return payload["data"]


def init_upload(token: str, video_size: int, caption: str, privacy_level: str) -> dict:
    chunk_size = min(10_000_000, video_size)
    total_chunks = (video_size + chunk_size - 1) // chunk_size
    response = requests.post(
        INIT_URL,
        headers=auth_headers(token),
        json={
            "post_info": {
                "title": caption,
                "privacy_level": privacy_level,
                "disable_duet": False,
                "disable_comment": False,
                "disable_stitch": False,
                "video_cover_timestamp_ms": 1000,
            },
            "source_info": {
                "source": "FILE_UPLOAD",
                "video_size": video_size,
                "chunk_size": chunk_size,
                "total_chunk_count": total_chunks,
            },
        },
        timeout=30,
    )
    response.raise_for_status()
    payload = response.json()
    if payload.get("error", {}).get("code") != "ok":
        raise RuntimeError(f"Upload init failed: {payload}")
    return payload["data"]


def upload_video(upload_url: str, video_path: Path) -> None:
    video_bytes = video_path.read_bytes()
    response = requests.put(
        upload_url,
        headers={
            "Content-Type": "video/mp4",
            "Content-Range": f"bytes 0-{len(video_bytes) - 1}/{len(video_bytes)}",
        },
        data=video_bytes,
        timeout=300,
    )
    response.raise_for_status()


def poll_status(token: str, publish_id: str, attempts: int = 20, delay: int = 5) -> dict:
    for attempt in range(1, attempts + 1):
        response = requests.post(
            STATUS_URL,
            headers=auth_headers(token),
            json={"publish_id": publish_id},
            timeout=30,
        )
        response.raise_for_status()
        payload = response.json()
        if payload.get("error", {}).get("code") != "ok":
            raise RuntimeError(f"Status check failed: {payload}")

        status = payload["data"].get("status")
        print(f"Publish status ({attempt}/{attempts}): {status}")
        if status in {"PUBLISH_COMPLETE", "FAILED"}:
            return payload["data"]
        time.sleep(delay)

    raise TimeoutError(f"Timed out waiting for publish_id={publish_id}")


def main() -> None:
    load_dotenv(SCRIPT_DIR / ".env")
    token = os.getenv("TIKTOK_ACCESS_TOKEN", "").strip()
    if not token:
        raise SystemExit("Set TIKTOK_ACCESS_TOKEN in .env")

    if not VIDEO_FILE.exists():
        raise SystemExit(f"Missing {VIDEO_FILE}. Run make_video.py first.")

    creator = query_creator_info(token)
    privacy_options = creator.get("privacy_level_options") or ["SELF_ONLY"]
    privacy_level = "PUBLIC_TO_EVERYONE" if "PUBLIC_TO_EVERYONE" in privacy_options else privacy_options[0]

    caption = build_caption()
    video_size = VIDEO_FILE.stat().st_size
    init_data = init_upload(token, video_size, caption, privacy_level)

    publish_id = init_data["publish_id"]
    upload_url = init_data.get("upload_url")
    if not upload_url:
        raise RuntimeError(f"No upload_url returned for publish_id={publish_id}")

    print(f"Uploading {VIDEO_FILE.name} ({video_size} bytes)...")
    upload_video(upload_url, VIDEO_FILE)

    result = poll_status(token, publish_id)
    print("TikTok upload complete.")
    print(result)


if __name__ == "__main__":
    main()