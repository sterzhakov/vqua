const path = require('path')
const { spawnSync } = require('child_process')

const rootPath = path.resolve(__dirname, '..')
const packagesPath = path.join(rootPath, 'packages')
const nodeModulesPath = path.join(rootPath, 'node_modules')
const jasminePath = path.join(
  nodeModulesPath,
  'jasmine',
  'bin',
  'jasmine.js'
)
const jsdomRegisterPath = require.resolve('jsdom-global/register')

const suites = [
  { name: 'dom2vqua', dom: true },
  { name: 'html2vqua' },
  { name: 'vqua-interpolate' },
  { name: 'vqua-navigation' },
  { name: 'vqua-router' },
  { name: 'vqua-server' },
  { name: 'vqua2string' },
  {
    name: 'vqua',
    dom: true,
    args: ['lib/**/*[sS]pec.js'],
  },
]

const nodePath = [
  packagesPath,
  nodeModulesPath,
  process.env.NODE_PATH,
].filter(Boolean).join(path.delimiter)

let failedSuites = 0

suites.forEach(({ name, dom = false, args = [] }) => {
  process.stdout.write(`\n===== ${name} =====\n`)

  const nodeArgs = [ ...process.execArgv ]

  if (dom) {
    nodeArgs.push('--require', jsdomRegisterPath)
  }

  const result = spawnSync(
    process.execPath,
    [ ...nodeArgs, jasminePath, ...args ],
    {
      cwd: path.join(packagesPath, name),
      env: Object.assign({}, process.env, { NODE_PATH: nodePath }),
      stdio: 'inherit',
    }
  )

  if (result.error) {
    failedSuites += 1
    console.error(result.error)
    return
  }

  if (result.status !== 0) {
    failedSuites += 1
  }
})

if (failedSuites > 0) {
  console.error(`\n${failedSuites} package suite(s) failed.`)
  process.exitCode = 1
} else {
  console.log('\nAll package suites passed.')
}
