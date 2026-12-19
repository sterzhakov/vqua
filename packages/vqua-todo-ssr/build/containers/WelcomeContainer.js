const { functional, html } = require('vqua')

module.exports = functional(() => [
  html.h1({}, 'Welcome!'),
  html.p({}, 'Test page.'),
])
