const { route } = require('vqua-router')

module.exports = [
  route('/', 'Welcome#index'),
  route('/about', 'Welcome#about'),
]
