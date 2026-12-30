---
name: minere-bedrock-test
description: Run MineRe Minecraft Bedrock Dedicated Server tests, GameTests, pack loading, scripted commands, or world probes on Windows. Use before launching bedrock_server.exe so tests share one firewall-approved path and use disposable data.
---

# MineRe Bedrock tests

From MineRe_Bedrock, run a vanilla startup check with
`python .agents/skills/minere-bedrock-test/scripts/bedrock_test.py`.
For pack tests use the helper directly in your Python harness.

```python
import sys
sys.path.insert(0, ".agents/skills/minere-bedrock-test/scripts")
from bedrock_test import workspace, launch

with workspace() as work:
    # Stage test packs and world configuration here before launching.
    with launch(work) as server:
        try:
            log, _ = server.communicate("list\nstop\n", timeout=150)
        except BaseException:
            server.kill()
            server.wait()
            raise
        print(log)
        assert server.returncode == 0 and "Server started" in log
```

- The helper locks one fixed folder, copies vanilla data and selects UDP ports. Keep the empty allowlist and LAN visibility disabled. BDS resolves data beside the executable regardless of cwd. Never run the base executable or stage another copy elsewhere.
- For custom packs, copy the required pack files into work / "behavior_packs" and work / "resource_packs". Use the staged manifest header UUIDs and versions in worlds/Test/world_behavior_packs.json and world_resource_packs.json. Build scripts as appropriate. Verify pack activation, content errors and the actual test result in logs. Vanilla startup alone does not validate MineRe.
- For asynchronous tests, drain stdout continuously, wait for readiness and test completion with a timeout, then send stop and wait. Save needed logs outside work before leaving the context. Everything staged there except the executable is disposable.
- On lock timeout retry later. If leftover data blocks launch, check for a running server and preserve unknown files. Never delete a live world. Report Minecraft service errors separately from pack failures.
- On this PC the fixed executable has a Public inbound block and a Private local subnet allowance. Leave notifications enabled. On a new machine or after moving the repo, the owner can stage the signed executable with workspace() and run scripts/setup-firewall.ps1 once in elevated PowerShell 7 after reviewing the rules and cleanup scope. Never run firewall setup as part of tests.
- If the sandbox cannot connect to Minecraft services, retry the same test with network access through the normal approval flow. Retain online authentication and the empty allowlist.

For CommonJS harnesses, obtain the test directory with require('./.agents/skills/minere-bedrock-test/scripts/node_test.cjs')() before staging any files. Adjust the relative import from the harness location. The wrapper runs the harness under the same Python lock. Spawn bedrock_server.exe from that directory, wait for exit and preserve logs outside it. Check existing scripts for ZIP extraction and temporary executable paths before running them.
