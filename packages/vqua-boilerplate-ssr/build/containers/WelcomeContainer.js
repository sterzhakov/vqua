const { functional, html } = require('vqua')

module.exports = functional(({ title = 'Welcome!' }) => [
  html.h1({}, title),
  html.p({}, 'Test page.'),
])
