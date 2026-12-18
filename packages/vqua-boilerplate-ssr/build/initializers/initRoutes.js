const routes = require('../config/routes')
const WelcomeController = require('../controllers/WelcomeController')
const { initRoutes } = require('vqua-router')

module.exports = () => initRoutes({
  routes,
  controllers: { WelcomeController: new WelcomeController() },
})
