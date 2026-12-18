const path = require('node:path')
const { spawnSync } = require('node:child_process')

const root = path.resolve(__dirname, '..')
const mode = process.argv[2]
const entry = mode === 'test' ? ['--test', 'scripts/demo-smoke.test.js'] : ['scripts/demo.js', mode]
const result = spawnSync(process.execPath, entry, {
  cwd: root,
  env: { ...process.env, NODE_PATH: path.join(root, 'packages') },
  stdio: 'inherit',
})

if (result.error) throw result.error
process.exitCode = result.status ?? 1
