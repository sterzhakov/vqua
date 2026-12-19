const { html } = require('vqua')

module.exports = () => [
  html.h1({}, 'Welcome!'),
  html.p({}, 'Test page.'),
]
