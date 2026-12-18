const path = require('node:path')
const createServer = require('vqua-server')
const layout = require('./layout')
const routes = require('../build/initializers/initRoutes')()

module.exports = publicDir => createServer({
  routes,
  layout,
  publicPath: path.relative(process.cwd(), publicDir),
  componentPath: path.relative(process.cwd(), path.join(__dirname, '../build/containers')),
})
