const { html } = require('vqua')

module.exports = () =>
  html.p({}, 'Hello ', html.span({}, 'world'), '!')
