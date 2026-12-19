const { html } = require('vqua')

module.exports = ({ title = 'Welcome!' }) => [
  html.h1({}, title),
  html.p({}, 'Test page.'),
]
