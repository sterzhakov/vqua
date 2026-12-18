const start = require('../../../scripts/demo-client')
const routes = require('./config/routes')

start(routes, {
  TasksContainer: require('./containers/TasksContainer'),
  WelcomeContainer: require('./containers/WelcomeContainer'),
})
