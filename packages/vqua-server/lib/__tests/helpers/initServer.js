const createServer = require('../../../index')
const { initRoutes } = require('vqua-router')

module.exports = (routes) => {

  const server = createServer({
    routes: initRoutes({ routes }),
    publicPath: './lib/__tests/public',
    componentPath: './lib/__tests/containers',
    layout: html => `<layout>${html}</layout>`
  })

  beforeAll((done) => {

    const onError = error => done.fail(error)
    server.once('error', onError)
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', onError)
      done()
    })

  })

  afterAll((done) => {

    if (!server.listening) return done()

    server.close(error => {
      if (error) done.fail(error)
      else done()
    })

  })

  return pathname => `http://127.0.0.1:${server.address().port}${pathname}`

}
