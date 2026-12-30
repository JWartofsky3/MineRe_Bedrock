"""Prepare disposable BDS data while keeping the executable path stable."""
from contextlib import contextmanager
import msvcrt
import shutil
import time
import socket
import subprocess
import tempfile
from pathlib import Path

SERVER = Path(__file__).resolve().parents[4] / "bedrock_server"
WORK = SERVER / "agent-test"
EXE = WORK / "bedrock_server.exe"


def prepare_data(work):
    work = Path(work).resolve()
    if not EXE.is_file():
        raise FileNotFoundError(EXE)

    for name in ("behavior_packs", "resource_packs", "config", "data", "definitions"):
        shutil.copytree(SERVER / name, work / name)
    for name in ("packetlimitconfig.json", "profanity_filter.wlist"):
        shutil.copy2(SERVER / name, work / name)
    for name in ("permissions.json", "allowlist.json"):
        (work / name).write_text("[]")
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as v4, socket.socket(socket.AF_INET6, socket.SOCK_DGRAM) as v6:
        v4.bind(("", 0))
        v6.bind(("::", 0))
        (work / "server.properties").write_text(f"""level-name=Test
server-port={v4.getsockname()[1]}
server-portv6={v6.getsockname()[1]}
enable-lan-visibility=false
allow-list=true
online-mode=true
allow-cheats=true
content-log-console-output-enabled=true
view-distance=6
""")
    return work


@contextmanager
def workspace():
    with (SERVER / "agent-test.lock").open("a+b") as lock:
        for attempt in range(121):
            try:
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
                break
            except OSError:
                if attempt == 120:
                    raise TimeoutError("Agent server busy. Retry later.")
                time.sleep(1)
        WORK.mkdir(exist_ok=True)
        if WORK.is_junction() or WORK.is_symlink() or any(p != EXE for p in WORK.iterdir()):
            raise RuntimeError("Inspect leftover agent-test data before reusing the server")
        source = SERVER / EXE.name
        if not EXE.exists() or EXE.stat().st_mtime_ns != source.stat().st_mtime_ns:
            shutil.copy2(source, EXE)
        with tempfile.TemporaryDirectory(dir=SERVER, prefix="agent-cleanup-") as cleanup:
            try:
                yield prepare_data(WORK)
            finally:
                for item in WORK.iterdir():
                    if item != EXE:
                        item.rename(Path(cleanup) / item.name)


def launch(work):
    return subprocess.Popen([str(EXE)], cwd=work, stdin=subprocess.PIPE,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                            text=True, encoding="utf-8", errors="replace",
                            creationflags=subprocess.CREATE_NO_WINDOW)


if __name__ == "__main__":
    with workspace() as work:
        print(EXE, work, sep="\n", flush=True)
        with launch(work) as server:
            try:
                output, _ = server.communicate("list\nstop\n", timeout=150)
            except BaseException:
                server.kill()
                server.wait()
                raise
            print(output)
            if server.returncode or "Server started" not in output or not (work / "worlds/Test/db").is_dir():
                raise SystemExit("Bedrock isolated startup failed")
