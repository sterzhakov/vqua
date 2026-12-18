const start = require('../../../scripts/demo-client')
const routes = require('./initializers/initRoutes')

start(routes(), {
  WelcomeContainer: require('./containers/WelcomeContainer'),
})
