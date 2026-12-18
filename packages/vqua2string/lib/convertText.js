const escapeHtml = require('./escapeHtml')

module.exports = (node) => {

  return escapeHtml(node.text)

}
