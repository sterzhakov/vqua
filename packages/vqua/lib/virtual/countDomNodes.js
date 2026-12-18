// @ts-check
const { TEXT_TYPE, TAG_TYPE, INSTANCE_TYPE } = require('../constants/nodeTypes')

/** @param {readonly import('../types/nodes.js').DomCountInput[]} nodes */
module.exports = (nodes) => {

  return nodes.reduce((counter, node) => {

    if (node && node.type == INSTANCE_TYPE) {

      return counter + node.childDomNodesCount

    } else

    if (node && node.type == TEXT_TYPE || node && node.type == TAG_TYPE) {

      return counter + 1

    } else {

      return counter

    }

  }, 0)

}
