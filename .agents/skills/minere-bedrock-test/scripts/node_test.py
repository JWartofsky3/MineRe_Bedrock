"""Hold the shared Bedrock lock until the Node harness exits."""
import subprocess
import sys
from bedrock_test import workspace

with workspace() as work:
    node, script, *args = sys.argv[1:]
    result = subprocess.run([node, script, "--minere-work", str(work), *args])
    sys.exit(result.returncode)
