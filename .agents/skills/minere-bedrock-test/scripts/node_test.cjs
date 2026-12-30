const path = require('node:path')
const { spawnSync } = require('node:child_process')

// Re-enter the same harness under Python's workspace lock, preserving cwd and arguments.
module.exports = function testWorkspace() {
  const expected = path.resolve(__dirname, '../../../../bedrock_server/agent-test')
  if (process.argv[2] === '--minere-work') {
    if (process.argv[3] !== expected) throw new Error('Unexpected Bedrock test path')
    process.argv.splice(2, 2)
    return expected
  }
  const result = spawnSync('python', ['-B', path.join(__dirname, 'node_test.py'),
    process.execPath, ...process.argv.slice(1)], { stdio: 'inherit', windowsHide: true })
  if (result.error) throw result.error
  process.exit(result.status ?? 1)
}
