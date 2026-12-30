@echo off
rem With no paths, keep the original pack-wide cutoff of 51200 bytes.
python "%~dp0tools\audio\compress_audio.py" %*
exit /b %errorlevel%
