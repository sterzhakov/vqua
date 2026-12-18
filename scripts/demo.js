const path = require('node:path')
const { copyFile } = require('node:fs/promises')
const { build } = require('esbuild')

const apps = { todo: 8081, boilerplate: 8000 }

async function createDemo(name) {
  const packageDir = path.resolve(__dirname, '../packages', `vqua-${name}-ssr`)
  const publicDir = path.join(packageDir, '.demo-dist')

  await build({
    entryPoints: [path.join(packageDir, 'build/index.js')],
    outfile: path.join(publicDir, 'index.js'),
    bundle: true,
    platform: 'browser',
    nodePaths: [path.resolve(__dirname, '../packages')],
  })

  await copyFile(path.join(packageDir, 'dist/index.css'), path.join(publicDir, 'index.css'))

  return require(path.join(packageDir, 'server'))(publicDir)
}

if (require.main === module) {
  const name = process.argv[2]

  if (!Object.hasOwn(apps, name)) throw new Error('Choose todo or boilerplate')

  createDemo(name).then(server => {
    server.listen(apps[name], '127.0.0.1', () => {
      console.log(`Vqua ${name}: http://127.0.0.1:${apps[name]}/`)
    })
  }).catch(error => {
    console.error(error)
    process.exitCode = 1
  })
}

module.exports = createDemo
