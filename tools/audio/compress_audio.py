"""Convert selected MineRe WAVs to 32 kHz mono PCM16 using FFmpeg."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

PACK_SOUNDS = Path(__file__).resolve().parents[2] / "MineRe_RP" / "sounds"


def probe(path):
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries",
         "stream=codec_name,channels,sample_rate,duration", "-of", "json", str(path)],
        check=True, capture_output=True, text=True,
    )
    streams = json.loads(result.stdout)["streams"]
    if not streams or float(streams[0].get("duration", 0)) <= 0:
        raise ValueError("No nonempty audio stream")
    return streams[0]


def compliant(info):
    return (info["codec_name"] == "pcm_s16le" and info["channels"] == 1
            and int(info["sample_rate"]) == 32000)


def convert(path, dry_run):
    source = probe(path)
    if compliant(source):
        return False
    if dry_run:
        print(f"Would convert {path}")
        return True
    with tempfile.TemporaryDirectory(dir=path.parent, prefix=".minere-audio-") as work:
        target = Path(work) / "converted.wav"
        subprocess.run(
            ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", str(path),
             "-map", "0:a:0", "-ac", "1", "-ar", "32000", "-c:a", "pcm_s16le",
             str(target)], check=True,
        )
        output = probe(target)
        if not compliant(output) or abs(float(output["duration"]) - float(source["duration"])) > 0.001:
            raise ValueError("Unexpected output format or duration")
        delta = path.stat().st_size - target.stat().st_size
        os.replace(target, path)
        print(f"Converted {path} (bytes saved: {delta})")
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__ + " Replaces files in place.")
    parser.add_argument("paths", nargs="*", type=Path,
                        help="WAV files or recursive folders. Defaults to the pack sounds folder.")
    parser.add_argument("--dry-run", action="store_true", help="List changes without writing")
    parser.add_argument("--min-bytes", type=int, help="Only process files larger than this size")
    args = parser.parse_args()
    # Preserve the original batch cutoff for a pack-wide run without paths.
    cutoff = args.min_bytes if args.min_bytes is not None else (0 if args.paths else 51200)
    files = set()
    for item in args.paths or [PACK_SOUNDS]:
        if item.is_dir():
            files.update(p.absolute() for p in item.rglob("*")
                         if p.suffix.lower() == ".wav" and p.is_file() and not p.is_symlink())
        elif item.is_file() and item.suffix.lower() == ".wav" and not item.is_symlink():
            files.add(item.absolute())
        else:
            parser.error(f"Expected a WAV file or folder: {item}")
    changed = failed = 0
    for path in sorted(files):
        try:
            if path.stat().st_size > cutoff:
                changed += convert(path, args.dry_run)
        except (OSError, ValueError, subprocess.CalledProcessError) as error:
            print(f"Failed {path}: {error}", file=sys.stderr)
            failed += 1
    action = "would convert" if args.dry_run else "converted"
    print(f"{len(files)} WAVs, {changed} {action}, {failed} failed")
    return int(bool(failed))


if __name__ == "__main__":
    sys.exit(main())
