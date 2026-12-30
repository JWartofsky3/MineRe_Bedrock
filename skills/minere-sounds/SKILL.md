---
name: minere-sounds
description: Prepare, compress, register, and verify MineRe Bedrock sound effects, mob calls, and ambient or attack variants.
---

Work from the MineRe_Bedrock root. Keep source takes, backups, and preview MP3s outside the active packs. Trim excess silence and fade cut edges without losing the onset or natural decay. Compare loudness against related calls.

Use **32,000 Hz mono PCM16 WAV** for pack sounds, even short ones. With Python, FFmpeg, and ffprobe on PATH, preview selected files or recursive folders first.

    .\compressAudio.bat --dry-run "MineRe_RP\sounds\mob\whale"
    .\compressAudio.bat "MineRe_RP\sounds\mob\whale\sonar.wav"

The launcher runs tools/audio/compress_audio.py. Explicit paths include all sizes. Without paths it scans the entire pack and only considers WAVs over 51,200 bytes. It skips compliant files and replaces originals after checking format and duration. Compression preserves timing and does not normalize levels.

Register extensionless paths in MineRe_RP/sounds/sound_definitions.json. Check every consumer before changing a shared pool. Map mob events in MineRe_RP/sounds.json, including water variants where applicable. For timed effects, match the client entity sound_effects alias to the animation cue and avoid duplicate triggers.

Audition the final WAV, check for clipping and verify the event-to-file chain. Distinguish file checks from in-game playback tests.
