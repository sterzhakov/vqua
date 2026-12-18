const { route, initRoutes } = require('vqua-router')
const TasksController = require('../controllers/TasksController')
const WelcomeController = require('../controllers/WelcomeController')

module.exports = initRoutes({
  routes: [
    route('/', TasksController.index),
    route('/welcome', WelcomeController.index),
  ],
})
